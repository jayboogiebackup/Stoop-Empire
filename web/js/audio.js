// STOOP EMPIRE audio. Everything is synthesised, there are no sound files.
//
//   audio.unlock()            call from the first user gesture (safe to call again)
//   audio.sfx(name, opts)     opts: { combo:0..1, vol:0..1, pitch:semitones, pan:-1..1, delay:seconds, speed:0..1 (mix_stir) }
//   audio.music(mode)         none street fever boss cop cutscene lab, plus moody (switches on the next beat)
//   audio.setSound(b) / setMusic(b) / pause() / resume()
//
// How it works: every sound effect and every instrument note is rendered ONCE, off the main thread, by an
// OfflineAudioContext into an AudioBuffer. At run time a tap or a note is just a buffer source and a gain, so the
// whole soundtrack costs next to nothing. Music is a small step sequencer playing those notes, not a fixed loop.
// Music and effects share one key (F minor / Ab major) so taps and fanfares sit inside the groove.

const SR = 44100;
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const db = d => Math.pow(10, d / 20);
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ───────────────────────────────────────── offline synth toolkit ─────────────────────────────────────────

let _noise, _ir;
const newBuf = (ch, len) => new AudioBuffer({ numberOfChannels: ch, length: len, sampleRate: SR });
function noiseBuf() {
  if (_noise) return _noise;
  _noise = newBuf(1, SR * 3); const d = _noise.getChannelData(0), r = rng(7);
  for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
  return _noise;
}
function roomIR() {
  if (_ir) return _ir;
  const n = Math.round(SR * 1.3); _ir = newBuf(2, n);
  for (let c = 0; c < 2; c++) {
    const d = _ir.getChannelData(c), r = rng(31 + c); let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR, k = 0.55 * Math.exp(-t * 2.2) + 0.08;            // gets darker as it decays
      lp += k * ((r() * 2 - 1) - lp);
      d[i] = lp * Math.exp(-t * 5.2) * Math.min(1, i / 300) * 0.32;
    }
  }
  return _ir;
}
function tanhCurve(drive) {
  const n = 1025, c = new Float32Array(n), m = Math.tanh(drive);
  for (let i = 0; i < n; i++) c[i] = Math.tanh((i / (n - 1) * 2 - 1) * drive) / m;
  return c;
}

/** Tiny patch language used by every sound below. Decay `d` is the time to fall 60 dB. */
class Kit {
  constructor(oc, rnd) {
    this.oc = oc; this.rnd = rnd; this.out = oc.createGain(); this.out.connect(oc.destination); this._wet = null;
  }
  get wet() {                                   // reverb send: use as `to: k.wet`, also passes the dry signal
    if (!this._wet) {
      const g = this._wet = this.oc.createGain(), c = this.oc.createConvolver();
      c.buffer = roomIR(); g.connect(this.out); g.connect(c).connect(this.out);
    }
    return this._wet;
  }
  r(a, b) { return a + (b - a) * this.rnd(); }
  env(t, a, h, d, g, to) {
    const n = this.oc.createGain(), p = n.gain;
    p.setValueAtTime(0, t); p.linearRampToValueAtTime(g, t + a); p.setValueAtTime(g, t + a + h);
    p.exponentialRampToValueAtTime(Math.max(1e-5, g * 0.001), t + a + h + d); p.setValueAtTime(0, t + a + h + d);
    n.connect(to || this.out); return n;
  }
  filt(type, f, q, to) {
    const n = this.oc.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q ?? 0.7; n.connect(to || this.out); return n;
  }
  drive(amt, to) { const n = this.oc.createWaveShaper(); n.curve = tanhCurve(amt); n.connect(to || this.out); return n; }
  gain(g, to) { const n = this.oc.createGain(); n.gain.value = g; n.connect(to || this.out); return n; }
  /** oscillator: f → f2 over s seconds */
  o({ type = 'sine', f, f2, s, t = 0, a = 0.002, h = 0, d = 0.1, g = 1, to, vib, vr = 5.5, vd = 0, det = 0, am, ar }) {
    const n = this.oc.createOscillator(); n.type = type; n.detune.value = det; n.frequency.setValueAtTime(f, t);
    if (f2) n.frequency.exponentialRampToValueAtTime(f2, t + (s || a + h + d));
    const end = t + a + h + d + 0.01;
    const e = this.env(t, a, h, d, g, to); n.connect(e);
    if (vib) this.lfo(vr, vib, n.detune, t + vd, end);
    if (am) { const m = this.gain(1, e); n.disconnect(); n.connect(m); this.lfo(ar, am, m.gain, t, end); }
    n.start(t); n.stop(end); return n;
  }
  lfo(rate, depth, param, t, end) {
    const l = this.oc.createOscillator(), g = this.oc.createGain(); l.frequency.value = rate;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(depth, t + 0.12); l.connect(g).connect(param); l.start(t); l.stop(end);
  }
  /** filtered noise: f → f2 over s seconds */
  n({ type = 'bandpass', f = 1000, f2, s, q = 1, t = 0, a = 0.001, h = 0, d = 0.1, g = 1, to, am, ar }) {
    const n = this.oc.createBufferSource(); n.buffer = noiseBuf(); n.loop = true;
    const e = this.env(t, a, h, d, g, to), b = this.filt(type, f, q, e), end = t + a + h + d + 0.01;
    b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + (s || a + h + d));
    if (am) this.lfo(ar, am, e.gain, t, end);
    n.connect(b); n.start(t, this.rnd() * 2.5); n.stop(end); return n;
  }
  /** two operator FM */
  fm({ f, ratio = 1, idx = 1, idxEnd = 0.01, id, t = 0, a = 0.002, h = 0, d = 0.5, g = 1, to, det = 0 }) {
    const c = this.oc.createOscillator(), m = this.oc.createOscillator(), mg = this.oc.createGain(), end = t + a + h + d + 0.01;
    c.frequency.value = f; c.detune.value = det; m.frequency.value = f * ratio;
    mg.gain.setValueAtTime(idx * f * ratio, t); mg.gain.exponentialRampToValueAtTime(Math.max(0.01, idxEnd * f * ratio), t + (id || d));
    m.connect(mg).connect(c.frequency); c.connect(this.env(t, a, h, d, g, to));
    c.start(t); m.start(t); c.stop(end); m.stop(end);
  }
  // ── reusable voices ──
  coin(f, t, d, g, to) {                        // bright metal disc
    this.o({ f, t, d, g: g * 0.6, to }); this.o({ f: f * 2.01, t, d: d * 0.6, g: g * 0.28, to });
    this.o({ f: f * 2.76, t, d: d * 0.5, g: g * 0.3, to }); this.o({ f: f * 5.4, t, d: d * 0.18, g: g * 0.12, to });
  }
  mallet(f, t, d, g, to) {                      // marimba
    this.o({ f, t, d, g: g * 0.8, to }); this.o({ f: f * 3.93, t, d: d * 0.22, g: g * 0.3, to });
    this.o({ f: f * 9.5, t, d: 0.03, g: g * 0.1, to }); this.n({ f: 2400, t, d: 0.015, g: g * 0.3, to });
  }
  bell(f, t, d, g, to) { this.fm({ f, ratio: 3.5, idx: 0.9, idxEnd: 0.05, id: d * 0.6, t, d, g: g * 0.7, to }); this.o({ f: f * 2, t, d: d * 0.5, g: g * 0.2, to }); }
  brass(f, t, len, g, to, { bright = 7, a = 0.025, rel = 0.16, f2, s, vib = 0 } = {}) {
    const e = this.env(t, a, len, rel, g, to), lp = this.filt('lowpass', f * 1.5, 1.1, e), end = t + a + len + rel + 0.02;
    const top = Math.min(9000, f * bright);
    lp.frequency.setValueAtTime(f * 1.5, t); lp.frequency.exponentialRampToValueAtTime(top, t + a * 1.8);
    lp.frequency.exponentialRampToValueAtTime(Math.max(f * 2, top * 0.45), t + a + len + rel);
    for (const det of [-9, 0, 8]) {
      const o = this.oc.createOscillator(); o.type = 'sawtooth'; o.detune.value = det; o.frequency.setValueAtTime(f * 0.97, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.035);
      if (f2) { o.frequency.setValueAtTime(f, t + a + len - (s || 0.1)); o.frequency.exponentialRampToValueAtTime(f2, t + a + len + rel); }
      if (vib) this.lfo(5.6, vib, o.detune, t + 0.12, end);
      const m = this.gain(0.33, lp); o.connect(m); o.start(t); o.stop(end);
    }
  }
  tromb(f, t, len, g, to, vib = 0, f2) {        // plunger mute "wah": resonant band opens and closes
    const e = this.env(t, 0.03, len, 0.12, g, to), bp = this.filt('bandpass', 380, 1.6, e), lp = this.gain(0.5, this.filt('lowpass', 700, 0.7, e)), end = t + len + 0.16;
    bp.frequency.setValueAtTime(380, t); bp.frequency.linearRampToValueAtTime(1250, t + Math.min(0.12, len * 0.5)); bp.frequency.linearRampToValueAtTime(420, t + len + 0.1);
    const o = this.oc.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.95, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len + 0.1);
    if (vib) this.lfo(6, vib, o.detune, t + 0.12, end);
    o.connect(bp); o.connect(lp); o.start(t); o.stop(end);
  }
  boom(t, g, { f = 150, f2 = 42, s = 0.12, d = 0.5, to } = {}) { const w = this.drive(2.2, to); this.o({ f, f2, s, t, a: 0.001, d, g, to: w }); this.n({ type: 'lowpass', f: 1800, t, d: 0.03, g: g * 0.35, to: w }); }
  crash(t, g, d = 1.2, to) { this.n({ type: 'highpass', f: 4200, t, d, g: g * 0.6, to }); this.n({ f: 8200, q: 0.8, t, d: d * 0.7, g: g * 0.5, to }); }
  snap(t, g, to) { this.n({ f: 1700, q: 3, t, d: 0.02, g: g * 0.5, to }); this.n({ f: 2300, q: 2.4, t: t + 0.012, d: 0.09, g, to }); }
  clunk(t, g, f = 180, to) { this.o({ f, f2: f * 0.5, t, d: 0.1, g, to }); this.n({ f: 1300, q: 1.2, t, d: 0.03, g: g * 0.7, to }); }
  bubble(f, t, g, to) { this.o({ f, f2: f * this.r(1.6, 2.3), s: 0.06, t, a: 0.004, d: 0.075, g, to }); }
  sparkle(t, dur, n, g, to) { const sc = [80, 84, 87, 92, 96, 99, 104]; for (let i = 0; i < n; i++) { const x = i / n; this.coin(hz(sc[Math.floor(this.rnd() * sc.length)]), t + dur * x + this.r(0, 0.03), 0.3, g * (1 - x * 0.6), to); } }
  bill(t, g, f = 4200, to) { for (let i = 0; i < 4; i++) this.n({ f: f * (1 + i * 0.12), q: 1.4, t: t + i * 0.011 + this.r(0, 0.003), d: 0.022 + (i === 3 ? 0.03 : 0), g: g * (0.5 + i * 0.17), to }); }
}

// ───────────────────────────────────────── sound effects ─────────────────────────────────────────
// d seconds · v variants (round robin) · l loudness in dB (loudest 50 ms, bass-discounted) · gap min ms between plays
// p priority (higher survives voice stealing) · j random detune in cents · duck [level, seconds] dips the music · st stereo

const P = { ab4: 68, c5: 72, eb5: 75, f5: 77, ab5: 80, bb5: 82, c6: 84, eb6: 87, f6: 89, ab6: 92 };
const arp = (k, notes, t, step, fn) => notes.forEach((m, i) => fn(hz(m), t + i * step, i));

export const SFX = {
  tap: { d: 0.13, v: 6, l: -25, gap: 34, j: 55, r(k, i) {
    const m = [1, 1.06, 0.94, 1.11, 0.9, 1.02][i];
    k.o({ f: 520 * m, f2: 250 * m, s: 0.03, a: 0.001, d: 0.1, g: 0.9 });
    k.o({ type: 'triangle', f: 980 * m, f2: 700 * m, s: 0.02, a: 0.001, d: 0.035, g: 0.32 });
    k.n({ f: 2300 * m, q: 1.1, d: 0.018, g: 0.8 }); k.n({ type: 'lowpass', f: 700, d: 0.05, g: 0.35 });
  } },
  _flick: { d: 0.12, v: 5, l: -26, gap: 0, j: 90, r(k, i) { k.bill(0, 0.9, 3600 + i * 260); k.o({ f: 260, f2: 150, s: 0.03, d: 0.05, g: 0.25 }); } },
  _ding: { d: 0.34, v: 3, l: -24, gap: 0, j: 7, r(k, i) { const f = hz(P.ab5); k.coin(f, 0.012, 0.3, 0.8); k.coin(f * [1.5, 2, 1.498][i], 0.05, 0.26, 0.42); k.fm({ f, ratio: 2, idx: 0.5, t: 0.012, d: 0.1, g: 0.3 }); } },
  sell: { layers: ['_flick', '_ding'], gap: 42 },
  crit: { d: 0.85, v: 3, l: -19, gap: 70, j: 25, p: 2, st: 1, r(k, i) {
    k.boom(0, 0.55, { f: 230, f2: 75, s: 0.06, d: 0.2 }); k.clunk(0.004, 0.5, 240); k.n({ f: 2600, q: 0.9, t: 0.02, d: 0.05, g: 0.5 });
    const w = k.gain(0.6, k.wet); for (const m of [[92, 96, 99], [92, 99, 104], [89, 96, 101]][i]) k.coin(hz(m), 0.085, 0.62, 0.7, w);
    k.n({ type: 'highpass', f: 6000, t: 0.085, d: 0.12, g: 0.3 }); for (let c = 0; c < 4; c++) k.coin(hz(96 + c * 2) * k.r(0.97, 1.03), 0.17 + c * 0.055, 0.14, 0.2, w);
  } },
  bignote: { d: 0.6, v: 3, l: -21, gap: 90, j: 20, p: 1, r(k, i) {
    k.bill(0, 0.7, 2600); k.bill(0.05, 0.6, 3400); k.boom(0.02, 0.5, { f: 170, f2: 80, s: 0.05, d: 0.16 });
    arp(k, [[80, 84, 87], [84, 87, 92], [77, 80, 84]][i], 0.04, 0.045, (f, t) => k.mallet(f, t, 0.36, 0.55));
  } },
  combo: { d: 0.26, v: 2, l: -25, gap: 60, j: 8, r(k, i) { const f = hz(P.eb5); k.mallet(f, 0, 0.2, 0.7); k.mallet(f * (i ? 1.5 : 1.3348), 0.05, 0.22, 0.8); k.o({ type: 'triangle', f: f * 2, t: 0.05, d: 0.12, g: 0.2 }); } },
  fever_start: { d: 2.1, l: -14, gap: 600, p: 5, st: 1, duck: [0.35, 0.8], r(k) {
    k.n({ f: 350, f2: 7000, s: 0.55, q: 1.6, a: 0.52, d: 0.05, g: 0.75 });
    const lp = k.filt('lowpass', 500, 5); lp.frequency.exponentialRampToValueAtTime(6000, 0.55);
    k.o({ type: 'sawtooth', f: hz(41), f2: hz(77), s: 0.55, a: 0.5, h: 0.02, d: 0.05, g: 0.3, to: lp }); k.o({ type: 'sawtooth', f: hz(48), f2: hz(84), s: 0.55, a: 0.5, h: 0.02, d: 0.05, g: 0.22, to: lp });
    const T = 0.58, w = k.gain(0.75, k.wet);
    k.boom(T, 1, { f: 190, f2: 40, s: 0.16, d: 0.8 }); k.crash(T, 0.55, 1.3, w); k.n({ f: 1500, q: 0.6, t: T, d: 0.18, g: 0.6 });
    for (const m of [53, 60, 63, 68, 72]) k.brass(hz(m), T, 0.3, 0.3, w, { bright: 9, a: 0.012, rel: 0.5 });
    arp(k, [80, 84, 87, 92, 96, 99], T + 0.1, 0.06, (f, t) => k.coin(f, t, 0.4, 0.3, w));
  } },
  fever_end: { d: 0.95, l: -21, gap: 500, p: 3, r(k) {
    const lp = k.filt('lowpass', 4200, 2); lp.frequency.exponentialRampToValueAtTime(260, 0.6);
    for (const m of [77, 80, 84]) k.o({ type: 'sawtooth', f: hz(m), f2: hz(m - 26), s: 0.62, a: 0.01, h: 0.3, d: 0.34, g: 0.26, to: lp });
    k.n({ f: 3500, f2: 300, s: 0.6, q: 1.2, a: 0.02, h: 0.2, d: 0.4, g: 0.25 }); k.clunk(0.6, 0.55, 150);
  } },
  grow: { d: 0.16, v: 5, l: -26, gap: 38, j: 60, r(k, i) { const f = [270, 300, 250, 330, 285][i]; k.o({ f, f2: f * 1.9, s: 0.06, a: 0.004, d: 0.09, g: 0.8 }); k.o({ type: 'triangle', f: f * 2, f2: f * 3.6, s: 0.05, a: 0.003, d: 0.05, g: 0.18 }); k.n({ f: 5200, q: 0.8, t: 0.01, a: 0.008, d: 0.05, g: 0.28 }); k.n({ f: 3000, q: 1.5, d: 0.01, g: 0.2 }); } },
  harvest: { d: 0.4, v: 4, l: -23, gap: 45, j: 30, r(k, i) {
    k.n({ f: 4200, f2: 7500, q: 1.1, a: 0.012, d: 0.1, g: 0.5 }); k.n({ f: 2600, q: 3, d: 0.012, g: 0.6 });
    k.o({ f: 260, f2: 880, s: 0.07, a: 0.003, d: 0.1, g: 0.6 }); const m = [77, 80, 84, 75][i]; k.mallet(hz(m), 0.055, 0.28, 0.6); k.coin(hz(m + 12), 0.1, 0.22, 0.2);
  } },
  ripe: { d: 0.55, v: 2, l: -28, gap: 120, j: 10, r(k, i) { k.bell(hz(i ? 87 : 84), 0, 0.35, 0.5); k.bell(hz(i ? 92 : 89), 0.08, 0.42, 0.6); } },
  plant: { d: 0.3, v: 3, l: -24, gap: 60, j: 50, r(k) { k.o({ f: 170, f2: 85, s: 0.05, d: 0.13, g: 0.9 }); k.n({ type: 'lowpass', f: 1100, f2: 300, a: 0.003, d: 0.12, g: 0.7 }); for (let i = 0; i < 4; i++) k.n({ f: k.r(1400, 3200), q: 2, t: 0.03 + i * 0.022, d: 0.022, g: 0.7 }); k.o({ f: 420, f2: 640, s: 0.05, t: 0.12, d: 0.08, g: 0.25 }); } },
  buy: { d: 0.36, v: 3, l: -23, gap: 48, j: 14, r(k, i) { const b = [72, 75, 68][i]; k.clunk(0, 0.4, 210); k.mallet(hz(b), 0.004, 0.2, 0.7); k.mallet(hz(b + [5, 5, 7][i]), 0.06, 0.28, 0.8); k.coin(hz(b + 24), 0.065, 0.2, 0.16); } },
  buy_big: { d: 0.9, v: 2, l: -19, gap: 120, j: 8, p: 2, st: 1, r(k, i) { const w = k.gain(0.65, k.wet); k.boom(0, 0.6, { f: 170, f2: 60, s: 0.07, d: 0.22 }); arp(k, i ? [68, 75, 80, 84] : [72, 77, 80, 87], 0, 0.06, (f, t) => { k.mallet(f, t, 0.35, 0.75, w); k.coin(f * 2, t, 0.25, 0.15, w); }); k.coin(hz(92), 0.25, 0.55, 0.45, w); k.coin(hz(99), 0.25, 0.5, 0.35, w); k.bill(0.05, 0.4, 3200); } },
  milestone: { d: 1.7, l: -17, gap: 250, p: 3, st: 1, duck: [0.55, 0.7], r(k) {
    const w = k.gain(0.65, k.wet); arp(k, [68, 72, 75, 80], 0, 0.085, (f, t) => { k.brass(f, t, 0.05, 0.4, w, { rel: 0.12 }); k.mallet(f * 2, t, 0.3, 0.4, w); });
    for (const m of [68, 72, 75, 80, 84]) k.brass(hz(m), 0.36, 0.3, 0.24, w, { bright: 8, rel: 0.5 }); k.boom(0.36, 0.7, { d: 0.4 }); k.crash(0.36, 0.25, 0.9, w); k.sparkle(0.42, 0.6, 9, 0.28, w);
  } },
  unlock: { d: 1.2, l: -19, gap: 200, p: 3, st: 1, duck: [0.65, 0.5], r(k) { const w = k.gain(0.65, k.wet); k.n({ f: 2800, q: 4, d: 0.014, g: 0.8 }); k.clunk(0.05, 0.6, 320); k.n({ f: 3600, q: 4, t: 0.05, d: 0.016, g: 0.7 }); arp(k, [75, 80, 84, 87, 92], 0.13, 0.055, (f, t, i) => k.bell(f, t, 0.35 + i * 0.09, 0.55, w)); } },
  nocash: { d: 0.36, v: 2, l: -24, gap: 160, j: 12, r(k) { for (const [m, t] of [[53, 0], [52, 0.11]]) { k.o({ type: 'square', f: hz(m), t, h: 0.03, d: 0.13, g: 0.4, to: k.filt('lowpass', 1900, 1) }); k.o({ f: hz(m), f2: hz(m - 3), t, d: 0.13, g: 0.4 }); k.n({ f: 700, q: 2, t, d: 0.03, g: 0.4 }); } } },
  customer_happy: { d: 0.5, v: 4, l: -25, gap: 110, j: 90, r(k, i) {   // cartoon "mm-HM!"
    const f = [300, 390, 250, 340][i], bp = k.filt('bandpass', 850, 1.1), w = k.gain(0.45, bp); k.filt('lowpass', 700, 1);
    for (const [t, a, b, h] of [[0, 1, 1.12, 0.05], [0.13, 1.18, 1.62, 0.09]]) { k.o({ type: 'sawtooth', f: f * a, f2: f * b, s: 0.12, t, a: 0.018, h, d: 0.1, g: 0.8, to: w, vib: 25, vr: 7 }); k.o({ f: f * a, f2: f * b, s: 0.12, t, a: 0.018, h, d: 0.1, g: 0.4 }); }
    k.coin(hz(P.c6 + 12), 0.2, 0.2, 0.1);
  } },
  customer_in: { d: 0.26, v: 4, l: -30, gap: 120, j: 80, r(k, i) { for (const t of [0, 0.105 + i * 0.006]) { k.o({ f: 340, f2: 190, s: 0.03, t, d: 0.06, g: 0.6 }); k.n({ f: 1700, q: 1.1, t, d: 0.03, g: 0.7 }); } } },
  boss_in: { d: 2.3, l: -14, gap: 800, p: 5, st: 1, duck: [0.25, 1.3], r(k) {
    const w = k.gain(0.7, k.wet), hit = (t, len, ms, g) => { k.boom(t, g, { f: 120, f2: 46, s: 0.1, d: 0.55 }); for (const m of ms) k.brass(hz(m), t, len, 0.34, w, { bright: 8, a: 0.016, rel: 0.22 }); };
    hit(0, 0.07, [41, 53, 60, 65], 0.7); hit(0.2, 0.07, [41, 53, 60, 65], 0.7); hit(0.42, 0.75, [42, 49, 54, 58, 66], 1);
    k.crash(0.42, 0.35, 1.4, w); for (let i = 0; i < 14; i++) k.o({ f: 92, f2: 70, t: 0.5 + i * 0.055, d: 0.14, g: 0.12 + i * 0.014 });
  } },
  boss_win: { d: 2.5, l: -15, gap: 800, p: 5, st: 1, duck: [0.25, 1.6], r(k) {   // bVI bVII I
    const w = k.gain(0.65, k.wet), ch = (t, len, ms) => { for (const m of ms) k.brass(hz(m), t, len, 0.28, w, { bright: 8, a: 0.014, rel: 0.25 }); k.boom(t, 0.7, { d: 0.35 }); };
    ch(0, 0.12, [49, 61, 65, 68, 73]); ch(0.22, 0.12, [51, 63, 67, 70, 75]); ch(0.44, 0.75, [53, 65, 69, 72, 77]); k.crash(0.44, 0.4, 1.5, w);
    arp(k, [77, 81, 84, 89, 93, 96, 101], 0.5, 0.07, (f, t) => k.bell(f, t, 0.5, 0.32, w)); for (let i = 0; i < 12; i++) k.coin(hz(89 + (i % 3) * 4) * k.r(0.98, 1.02), 0.95 + i * 0.05, 0.2, 0.17, w);
  } },
  boss_lose: { d: 1.9, l: -18, gap: 800, p: 5, st: 1, duck: [0.3, 1.3], r(k) { const w = k.gain(0.7, k.wet); [[60, 0, 0.16], [59, 0.24, 0.16], [58, 0.48, 0.16]].forEach(([m, t, l]) => { k.tromb(hz(m), t, l, 0.7, w); k.tromb(hz(m - 12), t, l, 0.4, w); }); k.tromb(hz(57), 0.74, 0.55, 0.8, w, 45, hz(52)); k.boom(0.74, 0.6, { f: 110, f2: 38, d: 0.6 }); } },
  cop_in: { d: 1.15, l: -20, gap: 500, p: 4, st: 1, duck: [0.55, 0.7], r(k) {   // whoop whoop
    const w = k.gain(0.6, k.wet), bp = k.filt('bandpass', 1300, 0.8, w);
    for (const t of [0, 0.42]) { k.o({ type: 'square', f: 480, f2: 1450, s: 0.24, t, a: 0.02, h: 0.26, d: 0.12, g: 0.55, to: bp }); k.o({ f: 480, f2: 1450, s: 0.24, t, a: 0.02, h: 0.26, d: 0.12, g: 0.35, to: w }); }
  } },
  cop_warn: { d: 0.5, l: -21, gap: 250, p: 4, r(k) { for (const [m, t, d] of [[83, 0, 0.09], [89, 0.1, 0.3]]) { k.o({ type: 'square', f: hz(m - 12), t, h: 0.04, d, g: 0.3, to: k.filt('lowpass', 3200, 2) }); k.mallet(hz(m), t, d, 0.7); } } },
  hide: { d: 0.34, v: 3, l: -21, gap: 120, j: 50, p: 2, r(k) { k.o({ f: 190, f2: 88, s: 0.05, d: 0.16, g: 1 }); k.n({ f: 420, q: 1.6, d: 0.12, g: 1 }); k.n({ f: 1100, f2: 700, q: 2.2, t: 0.004, d: 0.07, g: 1.3 }); k.n({ f: 1900, f2: 900, q: 1.2, t: 0.07, a: 0.03, d: 0.1, g: 0.32 }); k.o({ f: 150, f2: 95, t: 0.11, d: 0.08, g: 0.35 }); } },
  busted: { d: 2.9, l: -16, gap: 900, p: 5, st: 1, duck: [0.05, 2.3], r(k) {
    const scr = (t, f, f2, s, g) => { k.n({ f, f2, s, q: 2.4, t, a: 0.006, h: s * 0.7, d: s * 0.5, g }); k.o({ type: 'sawtooth', f: f / 5, f2: f2 / 5, s, t, a: 0.006, h: s * 0.7, d: s * 0.5, g: g * 0.22, to: k.filt('bandpass', 1500, 0.8) }); };
    scr(0, 700, 3600, 0.09, 1); scr(0.11, 3600, 900, 0.07, 0.9); scr(0.21, 900, 4800, 0.13, 1.1);
    const w = k.gain(0.7, k.wet); [[58, 0.5], [57, 0.78], [56, 1.06]].forEach(([m, t]) => k.tromb(hz(m), t, 0.17, 0.95, w)); k.tromb(hz(55), 1.34, 0.85, 1, w, 60, hz(53)); k.o({ f: hz(43), t: 1.34, a: 0.03, h: 0.4, d: 0.6, g: 0.2, to: w });
  } },
  smooth: { d: 1.2, l: -21, gap: 200, p: 3, st: 1, r(k) { const w = k.gain(0.65, k.wet); k.n({ f: 900, f2: 3800, s: 0.18, q: 1, a: 0.12, d: 0.12, g: 0.3 }); k.snap(0.16, 0.9, w); arp(k, [65, 68, 72, 75, 79, 84], 0.18, 0.038, (f, t) => k.fm({ f, idx: 1.1, id: 0.3, t, d: 0.75, g: 0.3, to: w })); } },
  pigeon: { d: 1.05, v: 2, l: -23, gap: 300, p: 2, j: 40, r(k, i) {
    const m = i ? 1.08 : 1, coo = (t, f, f2, h, g) => { k.o({ f: f * m, f2: f2 * m, s: h + 0.05, t, a: 0.03, h, d: 0.09, g, am: 0.45, ar: 27 }); k.o({ type: 'triangle', f: 2 * f * m, f2: 2 * f2 * m, s: h + 0.05, t, a: 0.03, h, d: 0.09, g: g * 0.3, am: 0.45, ar: 27 }); };
    coo(0, 400, 450, 0.06, 0.6); coo(0.17, 470, 600, 0.13, 1); coo(0.43, 500, 380, 0.12, 0.75);
    for (let j = 0; j < 6; j++) k.n({ f: 700 + (j % 2) * 500, f2: 380, q: 0.9, t: 0.5 + j * 0.075, a: 0.012, d: 0.055, g: 0.65 - j * 0.07 });
  } },
  crate_shake: { d: 0.42, v: 3, l: -23, gap: 90, j: 40, p: 2, r(k) { for (let i = 0; i < 5; i++) { const t = i * 0.062 + k.r(0, 0.012), f = k.r(330, 620); k.o({ f, f2: f * 0.8, t, a: 0.001, d: 0.06, g: 0.7 }); k.n({ f: f * 3.2, q: 3, t, d: 0.03, g: 0.6 }); k.coin(k.r(2200, 3600), t + 0.02, 0.06, 0.12); } } },
  crate_open: { d: 1.2, l: -19, gap: 150, p: 3, st: 1, duck: [0.6, 0.5], r(k) { const w = k.gain(0.65, k.wet); k.o({ type: 'sawtooth', f: 90, f2: 170, s: 0.12, a: 0.02, h: 0.07, d: 0.05, g: 0.3, am: 0.9, ar: 48, to: k.filt('bandpass', 1100, 2) }); k.clunk(0.13, 0.9, 200); k.n({ f: 1400, f2: 5200, s: 0.15, q: 0.8, t: 0.13, d: 0.25, g: 0.6 }); arp(k, [68, 75, 80], 0.17, 0.065, (f, t) => k.mallet(f, t, 0.4, 0.8, w)); k.sparkle(0.35, 0.3, 4, 0.22, w); } },
  rare: { d: 1.8, l: -17, gap: 250, p: 4, st: 1, duck: [0.45, 0.9], r(k) { const w = k.gain(0.65, k.wet); k.boom(0, 0.7, { d: 0.35 }); k.n({ type: 'highpass', f: 5000, d: 0.6, g: 0.25, to: w }); arp(k, [68, 72, 75, 80, 84, 87], 0, 0.062, (f, t) => { k.mallet(f, t, 0.3, 0.6, w); k.bell(f * 2, t, 0.4, 0.22, w); }); for (const m of [68, 75, 80, 84, 91]) k.brass(hz(m), 0.38, 0.35, 0.2, w, { rel: 0.5 }); k.boom(0.38, 0.6, { d: 0.4 }); k.sparkle(0.5, 0.7, 10, 0.3, w); } },
  legend: { d: 3.3, l: -14, gap: 500, p: 5, st: 1, duck: [0.15, 2.2], r(k) {
    const w = k.gain(0.65, k.wet), T = 0.45;
    k.n({ f: 300, f2: 8000, s: T, q: 1.2, a: T - 0.03, d: 0.04, g: 0.6 }); arp(k, [68, 70, 72, 75, 77, 80, 84], 0, 0.06, (f, t, i) => k.bell(f, t, 0.25, 0.2 + i * 0.05, w));
    const big = (t, len, ms, g) => { for (const m of ms) k.brass(hz(m), t, len, g, w, { bright: 9, a: 0.015, rel: 0.4 }); k.boom(t, 1, { f: 170, f2: 40, d: 0.7 }); k.crash(t, 0.45, 1.5, w); };
    big(T, 0.2, [49, 61, 65, 68, 77], 0.26); big(T + 0.34, 0.2, [51, 63, 67, 70, 79], 0.26); big(T + 0.68, 0.95, [44, 56, 63, 68, 72, 80, 84], 0.27);
    for (const m of [80, 84, 87]) k.o({ type: 'triangle', f: hz(m), t: T + 0.68, a: 0.15, h: 0.7, d: 0.7, g: 0.12, vib: 14, to: w });   // choir-ish halo
    k.sparkle(T + 0.75, 1.3, 22, 0.3, w);
  } },
  quest: { d: 0.8, l: -20, gap: 150, p: 3, st: 1, r(k) { const w = k.gain(0.65, k.wet); [[75, 0], [75, 0.09], [84, 0.18]].forEach(([m, t], i) => { k.mallet(hz(m), t, 0.35, 0.8, w); k.bell(hz(m + 12), t, i > 1 ? 0.6 : 0.2, 0.3, w); }); k.mallet(hz(80), 0.18, 0.35, 0.5, w); } },
  cash_big: { d: 1.5, v: 2, l: -19, gap: 150, p: 3, j: 15, st: 1, r(k) { const w = k.gain(0.65, k.wet); k.clunk(0, 0.7, 220); for (const m of [92, 96, 99]) k.coin(hz(m), 0.07, 0.5, 0.4, w); for (let i = 0; i < 18; i++) { const x = i / 18; k.coin(hz([92, 96, 99, 101, 104][i % 5]) * k.r(0.98, 1.02), 0.12 + x * x * 0.4 + x * 0.45, 0.16, 0.34 * (1 - x * 0.55), w); } k.bill(0.1, 0.4); k.bill(0.24, 0.35, 3400); k.bill(0.4, 0.25, 4600); } },
  mix_drop: { d: 0.36, v: 3, l: -22, gap: 70, j: 70, p: 1, r(k, i) { const f = 620 + i * 60; k.o({ f, f2: f * 0.35, s: 0.05, d: 0.07, g: 0.7 }); k.o({ f: f * 0.45, f2: f * 1.7, s: 0.07, t: 0.055, a: 0.005, d: 0.11, g: 0.9 }); k.n({ f: 2600, q: 1, t: 0.05, a: 0.004, d: 0.08, g: 0.35 }); k.bubble(f * 1.3, 0.17, 0.35); k.bubble(f * 1.7, 0.23, 0.22); } },
  mix_stir: { d: 0.7, v: 2, l: -25, gap: 200, j: 50, r(k) { k.n({ f: 500, f2: 1300, s: 0.3, q: 2.5, a: 0.12, h: 0.25, d: 0.25, g: 0.6, am: 0.3, ar: 7 }); for (let i = 0; i < 9; i++) k.bubble(k.r(380, 900), i * 0.06 + k.r(0, 0.03), k.r(0.3, 0.6)); } },
  mix_done: { d: 1.3, l: -19, gap: 250, p: 3, st: 1, duck: [0.6, 0.6], r(k) { const w = k.gain(0.65, k.wet); for (let i = 0; i < 8; i++) k.bubble(300 * Math.pow(1.17, i), i * 0.035, 0.5); k.n({ type: 'lowpass', f: 3500, f2: 350, s: 0.35, t: 0.29, d: 0.4, g: 0.7 }); k.boom(0.29, 0.5, { f: 200, f2: 70, d: 0.25 }); arp(k, [80, 84, 91, 92], 0.33, 0.07, (f, t) => k.bell(f, t, 0.55, 0.5, w)); } },
  discover: { d: 2.0, l: -18, gap: 400, p: 4, st: 1, duck: [0.4, 1.1], r(k) { const w = k.gain(0.65, k.wet); k.n({ f: 900, f2: 7000, s: 0.4, q: 1.4, a: 0.35, d: 0.1, g: 0.22 }); arp(k, [73, 77, 80, 84, 85, 91], 0, 0.075, (f, t) => { k.bell(f, t, 0.7, 0.4, w); k.mallet(f, t, 0.3, 0.4, w); }); for (const m of [61, 65, 68, 72, 79]) k.fm({ f: hz(m), idx: 1.3, id: 0.6, t: 0.46, d: 1.2, g: 0.3, to: w }); k.boom(0.46, 0.5, { d: 0.4 }); k.sparkle(0.5, 0.8, 10, 0.25, w); } },
  market_up: { d: 0.6, l: -22, gap: 200, p: 2, r(k) { [68, 72, 75, 80].forEach((m, i) => { k.o({ type: 'square', f: hz(m), t: i * 0.06, h: 0.025, d: 0.09, g: 0.25, to: k.filt('lowpass', 3000, 1) }); k.mallet(hz(m), i * 0.06, 0.2, 0.55); }); k.coin(hz(92), 0.2, 0.34, 0.4); } },
  market_dump: { d: 1.0, l: -19, gap: 200, p: 3, st: 1, r(k) { const w = k.gain(0.6, k.wet); k.n({ f: 2600, f2: 500, s: 0.18, q: 1.1, a: 0.05, d: 0.18, g: 0.5 }); k.boom(0.17, 0.9, { f: 150, f2: 55, s: 0.07, d: 0.26 }); k.n({ f: 500, q: 1, t: 0.17, d: 0.12, g: 0.7 }); for (let i = 0; i < 5; i++) k.bill(0.2 + i * 0.06, 0.5 - i * 0.05, 3200 + i * 300); arp(k, [87, 92, 96, 99], 0.3, 0.06, (f, t) => k.coin(f, t, 0.3, 0.35, w)); } },
  prestige: { d: 4.0, l: -14, gap: 1500, p: 5, st: 1, duck: [0.08, 3], r(k) {
    const w = k.gain(0.65, k.wet), T = 1.1; k.n({ f: 200, f2: 5500, s: T, q: 1, a: T - 0.05, d: 0.06, g: 0.7 });
    for (const m of [56, 63, 68]) k.brass(hz(m), 0, T - 0.1, 0.16, w, { a: 0.7, bright: 6, rel: 0.1 }); for (let i = 0; i < 12; i++) k.o({ f: 80 + i * 4, f2: 60 + i * 3, t: 0.2 + (i / 12) * 0.85, d: 0.12, g: 0.15 + i * 0.04 });
    k.boom(T, 1, { f: 200, f2: 34, s: 0.22, d: 1.2 }); k.crash(T, 0.55, 2, w); for (const m of [44, 56, 63, 68, 72, 75, 82]) k.brass(hz(m), T, 0.8, 0.26, w, { bright: 9, a: 0.012, rel: 1 });
    arp(k, [80, 84, 87, 91, 92, 96, 99, 104], T + 0.15, 0.1, (f, t) => k.bell(f, t, 0.9, 0.35, w)); k.sparkle(T + 0.9, 1.2, 14, 0.22, w);
  } },
  click: { d: 0.06, v: 3, l: -27, gap: 40, j: 40, r(k, i) { k.o({ f: 900 + i * 60, f2: 520, s: 0.015, a: 0.001, d: 0.035, g: 0.7 }); k.n({ f: 3200, q: 1.6, d: 0.01, g: 0.5 }); } },
  tab: { d: 0.13, v: 2, l: -27, gap: 60, j: 30, r(k) { k.o({ f: 480, f2: 420, s: 0.02, d: 0.04, g: 0.6 }); k.o({ f: 720, t: 0.035, d: 0.07, g: 0.55 }); k.n({ f: 2500, q: 1, d: 0.012, g: 0.3 }); k.n({ f: 1200, f2: 3000, q: 1, a: 0.03, d: 0.05, g: 0.14 }); } },
  explosion: { d: 3.4, l: -11, gap: 800, p: 6, st: 1, duck: [0.05, 2.4], r(k) {
    const w = k.gain(0.7, k.wet), dr = k.drive(3, w);
    k.n({ type: 'highpass', f: 1500, d: 0.05, g: 1.2 }); k.o({ f: 130, f2: 26, s: 0.7, a: 0.002, h: 0.1, d: 1.4, g: 1, to: dr });
    k.n({ type: 'lowpass', f: 7000, f2: 160, s: 1.3, q: 0.8, a: 0.003, h: 0.12, d: 1.7, g: 1.1, to: dr }); k.n({ f: 420, f2: 130, s: 0.9, q: 0.7, t: 0.02, h: 0.2, d: 1.2, g: 0.8, to: dr });
    k.n({ type: 'lowpass', f: 2200, f2: 200, s: 0.6, t: 0.26, a: 0.02, d: 0.8, g: 0.7, to: dr });
    for (let i = 0; i < 26; i++) { const t = 0.3 + k.rnd() ** 1.5 * 1.7; k.n({ f: k.r(500, 3800), q: 2.5, t, d: k.r(0.02, 0.07), g: k.r(0.15, 0.5) * (1 - t / 2.8), to: w }); }
    // the hubcap that always rolls to a stop
    let t = 1.75, s = 0.24; for (let i = 0; i < 13; i++) { k.fm({ f: 640, ratio: 1.41, idx: 1.4, id: 0.1, t, d: 0.2, g: 0.34 * (1 - i / 16), to: w }); t += s; s *= 0.78; }
  } },
  // lamps: a heavy switch and a rising hum, a click with a hiss, a dry double beep, a bulb going
  lamp_on: { d: 0.6, l: -20, gap: 120, p: 2, r(k) { k.clunk(0, 0.7, 260); k.o({ type: 'square', f: 110, f2: 220, s: 0.3, t: 0.03, a: 0.05, h: 0.12, d: 0.3, g: 0.3, to: k.filt('lowpass', 1400, 2) }); k.o({ f: 440, f2: 880, s: 0.28, t: 0.05, a: 0.04, d: 0.35, g: 0.3 }); } },
  lamp_off: { d: 0.45, l: -23, gap: 120, p: 2, r(k) { k.clunk(0, 0.7, 200); k.n({ type: 'highpass', f: 3800, f2: 1800, s: 0.3, t: 0.03, a: 0.01, d: 0.36, g: 0.5 }); } },
  lamp_warn: { d: 0.16, v: 2, l: -23, gap: 150, p: 3, r(k, i) { for (const t of [0, 0.07]) k.o({ type: 'square', f: 1180 + i * 40, t, a: 0.002, h: 0.02, d: 0.035, g: 0.4, to: k.filt('lowpass', 3000, 2) }); } },
  lamp_pop: { d: 1.0, l: -16, gap: 300, p: 4, st: 1, duck: [0.5, 0.6], r(k) { const w = k.gain(0.6, k.wet); k.n({ type: 'highpass', f: 1800, d: 0.05, g: 1.2 }); k.boom(0, 0.6, { f: 240, f2: 60, d: 0.16 }); for (let i = 0; i < 9; i++) k.o({ f: k.r(2400, 6200), t: 0.05 + k.rnd() * 0.4, a: 0.001, d: 0.09, g: 0.22, to: w }); k.o({ type: 'sawtooth', f: 300, f2: 55, s: 0.5, t: 0.05, a: 0.01, d: 0.5, g: 0.25, to: k.filt('lowpass', 1200, 2) }); } },
  whoosh: { d: 0.42, v: 3, l: -25, gap: 90, j: 90, r(k, i) { k.n({ f: 500 + i * 80, f2: 2900 + i * 300, s: 0.2, q: 1.3, a: 0.13, d: 0.2, g: 0.9 }); k.n({ type: 'lowpass', f: 500, a: 0.1, d: 0.18, g: 0.4 }); } },
  rain: { d: 6, l: -31, gap: 2500, p: 1, st: 1, r(k) {
    k.n({ type: 'highpass', f: 2600, a: 1, h: 3.4, d: 1.5, g: 0.3 }); k.n({ f: 900, q: 0.5, a: 1.2, h: 3, d: 1.7, g: 0.4 });
    const w = k.gain(0.5, k.wet); for (let i = 0; i < 90; i++) { const t = 0.3 + k.rnd() * 5; k.o({ f: k.r(1200, 3200), f2: k.r(700, 1100), s: 0.015, t, a: 0.001, d: 0.025, g: k.r(0.1, 0.5) * Math.min(1, (5.8 - t) / 1.5), to: w }); }
  } },
  sad: { d: 1.7, l: -22, gap: 500, p: 2, st: 1, duck: [0.6, 1], r(k) { const w = k.gain(0.7, k.wet); k.tromb(hz(63), 0, 0.28, 0.6, w, 15); k.tromb(hz(60), 0.36, 0.7, 0.65, w, 40, hz(59)); for (const m of [56, 60, 63]) k.fm({ f: hz(m), idx: 0.8, t: 0.36, d: 1.1, g: 0.16, to: w }); } },
  pop: { d: 0.12, v: 4, l: -25, gap: 40, j: 80, r(k, i) { const f = 380 + i * 45; k.o({ f, f2: f * 2.6, s: 0.035, a: 0.001, d: 0.06, g: 0.9 }); k.n({ f: 2400, q: 1, d: 0.01, g: 0.5 }); } },
  sting: { d: 2.0, l: -15, gap: 500, p: 4, st: 1, duck: [0.35, 1], r(k) { const w = k.gain(0.7, k.wet); k.boom(0, 0.6, { d: 0.2 }); k.n({ f: 1900, q: 0.8, d: 0.12, g: 0.6 }); k.boom(0.16, 1, { f: 170, d: 0.6 }); k.crash(0.16, 0.45, 1.4, w); for (const m of [41, 53, 60, 63, 68, 79]) k.brass(hz(m), 0.16, 0.3, 0.3, w, { bright: 9, a: 0.012, rel: 0.45 }); } },
};

// ───────────────────────────────────────── instruments ─────────────────────────────────────────
// `notes` = sampled pitches; anything in between is repitched from the nearest one. No notes = drum.

const every = (a, b, s) => { const o = []; for (let m = a; m <= b; m += s) o.push(m); return o; };
const INST = {
  rhodes: { notes: every(52, 76, 3), d: 2.9, g: 0.115, r(k, f) {
    const lp = k.filt('lowpass', 5200, 0.4); k.fm({ f, ratio: 1, idx: 1.0, idxEnd: 0.12, id: 1.1, a: 0.003, d: 3.2, g: 0.7, to: lp }); k.fm({ f, ratio: 7, idx: 0.16, idxEnd: 0.002, id: 0.4, a: 0.001, d: 1.1, g: 0.4, to: lp, det: 3 });
    k.o({ f: f * 2, d: 1.4, g: 0.08, to: lp }); k.n({ type: 'lowpass', f: 700, d: 0.025, g: 0.12 });
  } },
  bass: { notes: every(28, 43, 3), d: 1.9, g: 0.25, r(k, f) {   // 808: harmonics from the drive keep it audible on phone speakers
    const lp = k.filt('lowpass', 1700, 0.6), w = k.drive(3.6, lp); k.o({ f: f * 2.2, f2: f, s: 0.05, a: 0.003, h: 0.12, d: 2.3, g: 0.8, to: w }); k.o({ f: f * 2, a: 0.004, h: 0.05, d: 1.2, g: 0.22, to: w }); k.o({ type: 'sawtooth', f: f * 4, a: 0.004, d: 0.7, g: 0.1, to: lp }); k.o({ type: 'triangle', f: f * 6, a: 0.003, d: 0.35, g: 0.1, to: lp });
  } },
  whistle: { notes: every(72, 90, 3), d: 1.7, g: 0.1, r(k, f) { const w = k.gain(0.7, k.wet); k.o({ f: f * 0.94, f2: f, s: 0.045, a: 0.035, h: 1.2, d: 0.35, g: 0.8, vib: 22, vr: 5.3, vd: 0.2, to: w }); k.o({ f: f * 2, a: 0.05, h: 1.1, d: 0.35, g: 0.05, to: w }); k.n({ f: f * 1.02, q: 9, a: 0.03, h: 1.1, d: 0.35, g: 0.3, to: w }); } },
  pluck: { notes: every(60, 96, 4), d: 0.95, g: 0.19, st: 1, r(k, f) { const w = k.gain(0.75, k.wet); k.fm({ f, ratio: 3, idx: 0.9, idxEnd: 0.02, id: 0.12, a: 0.002, d: 0.75, g: 0.75, to: w }); k.o({ f: f * 5.05, d: 0.05, g: 0.12, to: w }); k.n({ f: 3000, q: 1, d: 0.01, g: 0.2, to: w }); } },
  pizz: { notes: every(36, 84, 4), d: 0.6, g: 0.24, r(k, f) { const lp = k.filt('lowpass', Math.min(6000, f * 9), 0.8); lp.frequency.exponentialRampToValueAtTime(f * 1.6, 0.16); k.o({ type: 'sawtooth', f: f * 1.01, f2: f, s: 0.03, a: 0.002, d: 0.42, g: 0.45, to: lp }); k.o({ type: 'triangle', f, a: 0.002, d: 0.6, g: 0.6, to: lp }); k.n({ f: 900, q: 1, d: 0.02, g: 0.25 }); } },
  marimba: { notes: every(60, 92, 4), d: 0.7, g: 0.2, st: 1, r(k, f) { k.mallet(f, 0, 0.6, 0.9, k.gain(0.75, k.wet)); } },
  synth: { notes: every(60, 92, 4), d: 0.5, g: 0.17, r(k, f) { const lp = k.filt('lowpass', 7500, 2.2); lp.frequency.exponentialRampToValueAtTime(f * 1.8, 0.2); for (const det of [-11, 0, 12]) k.o({ type: 'sawtooth', f, det, a: 0.002, h: 0.03, d: 0.4, g: 0.3, to: lp }); k.o({ type: 'square', f: f / 2, a: 0.002, d: 0.3, g: 0.18, to: lp }); } },
  brass: { notes: every(41, 68, 3), d: 0.8, g: 0.19, r(k, f) { k.brass(f, 0, 0.28, 0.7, k.gain(0.7, k.wet), { bright: 7, a: 0.018, rel: 0.35 }); } },
  strings: { notes: every(53, 80, 4), d: 0.6, g: 0.17, r(k, f) { const lp = k.filt('lowpass', 4200, 0.7, k.gain(0.7, k.wet)); for (const det of [-14, -4, 6, 15]) k.o({ type: 'sawtooth', f, det, a: 0.018, h: 0.07, d: 0.25, g: 0.25, to: lp }); k.n({ f: 4500, q: 0.8, a: 0.01, d: 0.05, g: 0.08, to: lp }); } },
  bub: { notes: every(68, 92, 6), d: 0.16, g: 0.15, r(k, f) { k.o({ f: f * 0.55, f2: f * 1.05, s: 0.05, a: 0.004, d: 0.1, g: 0.8 }); } },
  kick: { v: 2, d: 0.45, g: 0.4, r(k, _, i) { const w = k.drive(2.4); k.o({ f: 165, f2: i ? 50 : 54, s: 0.085, a: 0.001, h: 0.03, d: 0.36, g: 0.9, to: w }); k.n({ type: 'lowpass', f: 2600, d: 0.02, g: 0.4, to: w }); k.o({ type: 'triangle', f: 560, f2: 190, s: 0.03, a: 0.001, d: 0.06, g: 0.5 }); k.n({ f: 1900, q: 1, d: 0.012, g: 0.4 }); } },
  snare: { v: 3, d: 0.42, g: 0.46, r(k, _, i) { const w = k.gain(0.7, k.wet); k.o({ type: 'triangle', f: 235 + i * 6, f2: 168, s: 0.05, a: 0.001, d: 0.15, g: 0.7, to: w }); k.n({ f: 1900, q: 0.5, d: 0.16, g: 0.65, to: w }); k.n({ type: 'highpass', f: 4300, d: 0.2, g: 0.4, to: w }); } },
  clap: { v: 2, d: 0.4, g: 0.4, r(k) { const w = k.gain(0.7, k.wet); for (const t of [0, 0.011, 0.023]) k.n({ f: 1350, q: 1.1, t, d: 0.022, g: 0.8, to: w }); k.n({ f: 1500, q: 0.8, t: 0.032, d: 0.18, g: 0.8, to: w }); } },
  rim: { v: 2, d: 0.12, g: 0.34, r(k) { k.o({ type: 'triangle', f: 830, f2: 760, a: 0.001, d: 0.035, g: 0.7 }); k.o({ f: 1710, a: 0.001, d: 0.02, g: 0.4 }); k.n({ f: 2600, q: 2, d: 0.015, g: 0.5 }); } },
  hat: { v: 4, d: 0.09, g: 0.2, r(k, _, i) { k.n({ type: 'highpass', f: 7200 + i * 250, d: 0.055 + i * 0.006, g: 0.9 }); k.n({ f: 9800, q: 2, d: 0.03, g: 0.5 }); } },
  ohat: { v: 1, d: 0.4, g: 0.15, r(k) { k.n({ type: 'highpass', f: 6800, h: 0.03, d: 0.36, g: 0.9 }); k.n({ f: 9200, q: 1.5, d: 0.25, g: 0.4 }); } },
  shaker: { v: 3, d: 0.12, g: 0.17, r(k) { k.n({ f: 5600, q: 1.1, a: 0.022, d: 0.075, g: 0.9 }); } },
  snap: { v: 2, d: 0.3, g: 0.42, r(k) { k.snap(0, 0.9, k.gain(0.8, k.wet)); } },
  tom: { notes: [41, 48], d: 0.5, g: 0.32, r(k, f) { const w = k.drive(1.8); k.o({ f: f * 1.7, f2: f, s: 0.07, a: 0.001, d: 0.42, g: 0.9, to: w }); k.n({ f: 900, q: 0.8, d: 0.035, g: 0.4, to: w }); } },
  crash: { v: 1, d: 1.8, g: 0.2, st: 1, r(k) { k.crash(0, 0.9, 1.6); } },
  crackle: { v: 1, d: 5, g: 0.045, raw: 1, loop: 1, r(k) {
    k.n({ type: 'bandpass', f: 1400, q: 0.3, a: 0.001, h: 5, d: 1, g: 0.09 }); for (let i = 0; i < 105; i++) { const t = 0.02 + k.rnd() * 4.9; k.n({ f: k.r(1200, 5200), q: 1.5, t, a: 0.0004, d: k.r(0.002, 0.008), g: k.rnd() ** 3 * 1.6 + 0.1 }); }
  } },
};

// ───────────────────────────────────────── song data ─────────────────────────────────────────

/** r = bass root, v = rootless keyboard voicing */
export const CHORDS = {
  Fm9: { r: 29, v: [56, 60, 63, 67] }, Dbmaj9: { r: 37, v: [53, 56, 60, 63] }, Bbm9: { r: 34, v: [56, 60, 61, 65] },
  'C7#9': { r: 36, v: [52, 58, 63, 67] }, C7b9: { r: 36, v: [52, 58, 61, 67] }, Ebm9: { r: 39, v: [54, 58, 61, 65] }, Ab13: { r: 32, v: [54, 58, 60, 65] },
  Eb13: { r: 39, v: [55, 61, 65, 72] }, Abmaj9: { r: 32, v: [55, 58, 60, 63] }, Gm7b5: { r: 31, v: [53, 58, 61, 67] }, Fm6: { r: 29, v: [56, 60, 62, 67] },
  Gbmaj7: { r: 30, v: [53, 58, 61, 65] }, Fm: { r: 29, v: [53, 56, 60, 65] }, Db: { r: 37, v: [53, 56, 61, 65] },
};
const PROG = {
  A: ['Fm9', 'Dbmaj9', 'Bbm9', 'C7#9'], B: ['Dbmaj9', 'C7b9', 'Fm9', ['Ebm9', 'Ab13']], C: ['Bbm9', 'Eb13', 'Abmaj9', 'Dbmaj9'], D: ['Gm7b5', 'C7b9', 'Fm9', ['Fm9', 'C7#9']],
  boss: ['Fm', 'Fm', 'Gbmaj7', 'C7b9'], boss2: ['Fm', 'Db', 'Gbmaj7', 'C7b9'], cop: ['Fm6', 'Fm6', 'Bbm9', 'C7#9'], lab: ['Abmaj9', 'Fm9', 'Dbmaj9', 'Eb13'], lab2: ['Dbmaj9', 'C7b9', 'Fm9', 'Eb13'],
  moody: ['Fm9', 'Dbmaj9', 'Gm7b5', 'C7b9'],
};
/** Melodies: [bar, step, midi, length in 16ths] over a four bar progression */
export const TUNES = {
  hookA: { over: 'A', n: [[0, 0, 72, 3], [0, 3, 75, 3], [0, 6, 77, 4], [0, 12, 80, 2], [0, 14, 79, 2], [1, 0, 77, 6], [1, 8, 75, 3], [1, 11, 72, 5], [2, 0, 73, 3], [2, 3, 77, 3], [2, 6, 80, 4], [2, 12, 82, 2], [2, 14, 80, 2], [3, 0, 79, 6], [3, 8, 76, 3], [3, 11, 72, 5]] },
  hookA2: { over: 'A', n: [[0, 2, 84, 2], [0, 4, 80, 2], [0, 6, 77, 5], [0, 14, 75, 2], [1, 0, 77, 3], [1, 3, 80, 7], [2, 2, 85, 2], [2, 4, 82, 2], [2, 6, 77, 5], [2, 14, 80, 2], [3, 0, 79, 3], [3, 3, 76, 3], [3, 6, 79, 3], [3, 10, 82, 4]] },
  hookB: { over: 'B', n: [[0, 0, 80, 4], [0, 4, 77, 2], [0, 6, 80, 2], [0, 8, 84, 6], [1, 0, 82, 4], [1, 4, 79, 2], [1, 6, 76, 2], [1, 8, 79, 6], [2, 0, 80, 3], [2, 3, 79, 3], [2, 6, 77, 4], [2, 12, 72, 4], [3, 0, 77, 3], [3, 3, 78, 3], [3, 6, 82, 2], [3, 8, 84, 3], [3, 11, 82, 2], [3, 13, 80, 3]] },
  bridge: { over: 'C', n: [[0, 4, 77, 4], [0, 8, 80, 3], [0, 11, 84, 5], [1, 0, 82, 4], [1, 4, 79, 8], [2, 4, 75, 4], [2, 8, 79, 3], [2, 11, 82, 5], [3, 0, 80, 4], [3, 4, 77, 8]] },
  lonely: { over: 'moody', n: [[0, 4, 79, 4], [0, 8, 75, 3], [0, 11, 72, 5], [1, 4, 77, 4], [1, 8, 75, 3], [1, 11, 72, 5], [2, 4, 73, 4], [2, 8, 77, 3], [2, 11, 79, 5], [3, 0, 76, 10]] },
  boss: { over: 'boss', n: [[0, 0, 72, 2], [0, 3, 73, 1], [0, 4, 72, 2], [0, 8, 68, 2], [0, 12, 65, 3], [1, 0, 72, 2], [1, 3, 73, 1], [1, 4, 72, 2], [1, 8, 77, 2], [1, 12, 72, 3], [2, 0, 73, 2], [2, 3, 77, 1], [2, 4, 73, 2], [2, 8, 70, 2], [2, 12, 66, 3], [3, 0, 67, 2], [3, 4, 70, 2], [3, 8, 73, 2], [3, 12, 76, 4]] },
  sneak: { over: 'cop', n: [[0, 2, 68, 2], [0, 4, 72, 2], [0, 7, 71, 1], [0, 8, 72, 3], [1, 2, 74, 2], [1, 4, 72, 2], [1, 7, 71, 1], [1, 8, 68, 3], [2, 2, 73, 2], [2, 4, 77, 2], [2, 7, 76, 1], [2, 8, 77, 3], [3, 2, 76, 2], [3, 4, 75, 2], [3, 8, 70, 2], [3, 10, 67, 3]] },
  lab: { over: 'lab', n: [[0, 0, 75, 2], [0, 3, 79, 2], [0, 6, 82, 2], [0, 10, 84, 3], [1, 0, 80, 2], [1, 3, 84, 2], [1, 6, 79, 2], [1, 10, 75, 3], [2, 0, 77, 2], [2, 3, 80, 2], [2, 6, 84, 2], [2, 10, 87, 3], [3, 0, 85, 2], [3, 3, 82, 2], [3, 6, 79, 2], [3, 10, 77, 4]] },
  silly: { over: 'A', n: [[0, 0, 77, 2], [0, 2, 80, 2], [0, 4, 84, 2], [0, 8, 80, 2], [0, 10, 77, 2], [1, 0, 77, 2], [1, 4, 80, 2], [1, 8, 75, 2], [1, 10, 72, 2], [2, 0, 73, 2], [2, 2, 77, 2], [2, 4, 82, 2], [2, 8, 80, 2], [2, 10, 77, 2], [3, 0, 79, 2], [3, 4, 76, 2], [3, 8, 79, 2], [3, 11, 72, 2]] },
};
// drum rows: X loud  x normal  o soft  - ghost
const VEL = { X: 1, x: 0.75, o: 0.48, '-': 0.24 };
const KICKS = ['X.....x...X.....', 'X..x......Xo....', 'X......x..X..o..', 'X.....x...x..x..'];
const SNARES = ['....X.......X...', '....X..-.-..X...', '....X..-....X..-', '....X....-..X.-.'];
const HATS = ['x.x.x.x.x.x.x.x.', 'x.xox.x.x.xox.xo', 'x.o.x.oox.o.x.o.', 'xoo.x.o.xoo.x.oo'];
const COMPS = [[[0, 8], [10, 5]], [[0, 3], [6, 4], [11, 4]], [[0, 14]], [[2, 4], [7, 3], [10, 5]]];
const BASSES = [[[0, 'r', 5], [7, 'r', 2], [10, 'r', 3], [14, 'a', 2]], [[0, 'r', 6], [8, '5', 2], [10, 'r', 4], [15, 'a', 1]], [[0, 'r', 3], [3, 'o', 2], [7, 'r', 3], [11, '5', 2], [14, 'a', 2]], [[0, 'r', 9], [11, 'r', 3]]];
const SCALE = [5, 7, 8, 10, 0, 1, 3];                                  // F natural minor

// street arrangement: 4 bars each, 48 bars ≈ 2¼ minutes before it repeats, and fills/patterns vary every pass
const STREET = [
  { p: 'A', k: 0, s: 0, h: 0, c: 2, b: null }, { p: 'A', k: 0, s: 1, h: 1, c: 0, b: 0 }, { p: 'A', k: 1, s: 1, h: 1, c: 0, b: 0, tune: 'hookA', on: 'whistle' },
  { p: 'A', k: 2, s: 2, h: 2, c: 1, b: 2, arp: 1 }, { p: 'B', k: 0, s: 1, h: 1, c: 0, b: 1, tune: 'hookB', on: 'whistle' }, { p: 'B', k: 1, s: 3, h: 2, c: 3, b: 1, arp: 2 },
  { p: 'C', k: null, s: null, rim: 1, h: 0, c: 2, b: 3, tune: 'bridge', on: 'pluck' }, { p: 'D', k: 3, s: 1, h: 3, c: 0, b: 0, arp: 1 }, { p: 'A', k: 2, s: 1, h: 3, c: 0, b: 2, tune: 'hookA', on: 'whistle', arp: 3 },
  { p: 'A', k: 1, s: 2, h: 1, c: 3, b: 0 }, { p: 'B', k: 3, s: 3, h: 2, c: 0, b: 1, tune: 'hookB', on: 'pluck' }, { p: 'A', k: 0, s: 1, h: 1, c: 1, b: 2, tune: 'hookA2', on: 'whistle' },
];
const ARPS = { 1: [[2, 0], [5, 1], [7, 2], [10, 3], [13, 2]], 2: [[0, 3], [3, 2], [6, 1], [8, 2], [11, 3]], 3: [[4, 3], [7, 2], [12, 3]] };

/** Each mode: tempo, swing (0.5 straight), instruments, and step(s, bar, i, t) which plays one 16th. */
export const MODES = {
  street: { bpm: 86, swing: 0.58, bars: 48, keyCut: 3300, crackle: 1, inst: ['kick', 'snare', 'hat', 'ohat', 'rim', 'rhodes', 'bass', 'whistle', 'pluck', 'crackle', 'shaker'],
    step(s, bar, i, t) {
      const q = STREET[(bar >> 2) % 12], b = bar & 3, last = b === 3, ch = s.chord(PROG[q.p], bar, i), pass = s.pass;
      const alt = (n, len) => (n + pass + (b === 2 ? 1 : 0)) % len;
      if (q.k !== null) s.row(KICKS[b === 1 ? alt(q.k, 4) : q.k], 'kick', i, t);
      if (last && (bar >> 2) % 2 && q.s !== null) s.row('....X..o.oX.X.xo', 'snare', i, t, 0.85); else if (q.s !== null) s.row(SNARES[q.s], 'snare', i, t);
      if (q.rim) { s.row('....x.....o.x...', 'rim', i, t); s.row('xoxoxoxoxoxoxoxo', 'shaker', i, t, 0.8); if (b === 0) s.row('X...............', 'kick', i, t); }
      s.row(HATS[last ? alt(q.h, 4) : q.h], 'hat', i, t); if (last && i === 14) s.hit('ohat', t, 0.8);
      s.comp(COMPS[b === 3 ? (q.c + 1) % 4 : q.c], ch, i, t); if (q.b !== null) s.bassline(BASSES[q.b], PROG[q.p], bar, i, t);
      if (q.tune) s.tune(q.tune, q.on, b, i, t); if (q.arp && !(q.arp === 1 && b === 1)) s.arp(ARPS[q.arp], 'pluck', ch, i, t, 0.62, 12);
    } },
  fever: { bpm: 92, swing: 0.52, bars: 8, keyCut: 7000, pump: 1, inst: ['kick', 'snare', 'clap', 'hat', 'ohat', 'crash', 'rhodes', 'bass', 'synth', 'pluck', 'whistle'],
    step(s, bar, i, t) {
      const b = bar & 3, ch = s.chord(PROG.B, bar, i), L = s.len16;
      s.row(['X..x..X...X..x..', 'X.....X..xX.....', 'X..x..X...X..x..', 'X.X...X...X.X.xx'][b], 'kick', i, t); s.row('....X.......X...', 'clap', i, t); s.row(b === 3 ? '....X.......XoxX' : '....X.......X...', 'snare', i, t, 0.8);
      s.hit('hat', t, i % 4 === 2 ? 1 : i % 2 ? 0.6 : 0.8); if (i % 4 === 2) s.hit('ohat', t, 0.55);           // double time 16ths plus trap rolls
      if ((b === 1 && i >= 12) || (b === 3 && i >= 8) || i === 7) { s.hit('hat', t + L / 2, 0.6); if (b === 3 && i >= 12) { s.hit('hat', t + L / 4, 0.5); s.hit('hat', t + L * 0.75, 0.5); } }
      if (bar % 4 === 0 && i === 0) s.hit('crash', t, 0.8);
      s.comp([[0, 3], [3, 3], [6, 4], [11, 3]], ch, i, t, 0.9); s.bassline([[0, 'r', 3], [3, 'r', 2], [6, 'o', 2], [8, 'r', 3], [11, '5', 2], [14, 'a', 2]], PROG.B, bar, i, t);
      s.arp(every(0, 15, 1).filter(x => x % 4 !== 3).map(x => [x, [0, 2, 1, 3][x % 4] + (x > 7 ? 1 : 0)]), 'synth', ch, i, t, i % 4 ? 0.6 : 0.85, 12);
      s.tune('hookB', 'pluck', b, i, t, 0.95, bar > 3 ? 0 : 12); if (bar > 3) s.tune('hookB', 'whistle', b, i, t, 0.9);
    } },
  boss: { bpm: 100, swing: 0.5, bars: 16, keyCut: 4500, inst: ['kick', 'snare', 'hat', 'rim', 'tom', 'crash', 'bass', 'brass', 'strings', 'synth'],
    step(s, bar, i, t) {
      const b = bar & 3, sec = bar >> 2, pr = sec & 1 ? PROG.boss2 : PROG.boss, ch = s.chord(pr, bar, i), hot = sec > 0;
      s.row(hot ? 'X..xX..xX..xX.x.' : 'X.....x.X.....x.', 'kick', i, t); s.row(b === 3 ? '....X..o....XxXX' : '....X.......X..o', 'snare', i, t); s.row(sec === 3 ? 'xoxoxoxoxoxoxoxo' : 'x.x.x.x.x.x.x.x.', 'hat', i, t); s.row('x...o...x...o...', 'rim', i, t, 0.7);
      if (b === 3 && i >= 8) s.note('tom', i & 2 ? 41 : 48, t, 0.4, i & 1 ? 0.45 : 0.8, 'drums'); if (bar % 8 === 0 && i === 0) s.hit('crash', t, 0.8);
      const r = ch.r, line = [0, 0, 12, 0, 0, 7, 0, 1]; if (i % 2 === 0) { const x = line[i / 2], up = x === 1 ? (r === 29 ? 1 : r === 36 ? 1 : -1) : x === 7 && r === 30 ? 7 : x; s.note('bass', r + up, t, s.len16 * 1.7, i % 8 ? 0.8 : 1, 'bass'); }   // galloping octave ostinato
      if (hot || i < 1) for (const [st, len] of [[0, 3], [6, 2], [14, 1]]) if (i === st) for (const m of ch.v.slice(0, 3)) s.note('brass', m, t, len * s.len16, st ? 0.6 : 0.9, 'keys');
      if (sec !== 0 && (i & 1) === 0) s.note('strings', ch.v[(i >> 1) % 4] + 12, t, s.len16, i % 4 ? 0.5 : 0.75, 'keys'); if (sec === 0 || sec >= 2) s.tune('boss', 'synth', b, i, t, 0.95); if (sec === 3) s.tune('boss', 'synth', b, i, t, 0.6, 12);
    } },
  cop: { bpm: 86, vol: 1.4, swing: 0.64, bars: 8, keyCut: 2800, inst: ['kick', 'hat', 'snap', 'shaker', 'pizz', 'rhodes', 'marimba'],
    step(s, bar, i, t) {
      const b = bar & 3, ch = s.chord(PROG.cop, bar, i);
      const walk = [[41, 44, 46, 47], [48, 47, 46, 44], [46, 49, 53, 49], [48, 46, 43, 40]][b]; if (i % 4 === 0) s.note('pizz', walk[i / 4], t, 0.5, i ? 0.95 : 1.1, 'bass'); if (i === 15 && b & 1) s.note('pizz', walk[3] - (b === 3 ? 0 : 3), t, 0.2, 0.5, 'bass');
      s.row('....x.......x...', 'snap', i, t); s.row('x...x..ox...x..o', 'hat', i, t, 0.7); if (b === 0) s.row('x...............', 'kick', i, t, 0.6);
      s.tune('sneak', 'pizz', b, i, t, 0.95); if (bar > 3) s.tune('sneak', 'marimba', b, i, t, 0.45, 12); s.comp([[6, 1], [14, 1]], ch, i, t, 0.55);
    } },
  lab: { bpm: 90, vol: 1.1, swing: 0.55, bars: 16, keyCut: 3600, inst: ['kick', 'snap', 'hat', 'shaker', 'rhodes', 'bass', 'marimba', 'bub', 'pluck'],
    step(s, bar, i, t) {
      const b = bar & 3, sec = bar >> 2, pr = sec === 2 ? PROG.lab2 : PROG.lab, ch = s.chord(pr, bar, i);
      s.row(b & 1 ? 'X.....x..x......' : 'X.....x...x.....', 'kick', i, t, 0.8); s.row('....x.......x...', 'snap', i, t); s.row('xoxoxoxoxoxoxoxo', 'shaker', i, t, 0.9); if (sec & 1) s.row(HATS[2], 'hat', i, t, 0.8);
      s.comp(sec === 2 ? COMPS[1] : COMPS[2], ch, i, t, 0.8); s.bassline([[0, 'r', 4], [6, 'o', 2], [10, 'r', 3], [14, 'a', 2]], pr, bar, i, t, 0.85);
      s.arp([[1, 0], [3, 2], [5, 1], [7, 3], [9, 2], [11, 0], [13, 3], [15, 1]], 'bub', ch, i, t, 0.7, 24); if (sec !== 2 && sec !== 0) s.tune('lab', 'marimba', b, i, t); if (sec === 2) s.arp(ARPS[2], 'pluck', ch, i, t, 0.7, 12);
    } },
  cutscene: { bpm: 80, vol: 1.4, swing: 0.6, bars: 16, keyCut: 3000, crackle: 1, inst: ['kick', 'shaker', 'snap', 'pizz', 'marimba', 'whistle', 'crackle'],
    step(s, bar, i, t) {                                               // tiptoe oom-pah; every visit starts on the next section
      const b = bar & 3, sec = bar >> 2, pr = sec % 2 ? PROG.B : PROG.A, ch = s.chord(pr, bar, i);
      if (i % 8 === 0) s.note('pizz', ch.r + (i ? 7 : 12), t, 0.5, 1, 'bass'); if (i % 8 === 4) for (const m of ch.v.slice(1)) s.note('pizz', m, t, 0.3, 0.5, 'keys');
      s.row('X.......x.......', 'kick', i, t, 0.6); s.row('....x.......x..o', 'snap', i, t, 0.8); s.row('x.ox..oxx.ox..ox', 'shaker', i, t, 0.8);
      if (sec % 2) { s.tune('hookB', 'whistle', b, i, t, 0.8); s.arp(ARPS[3], 'marimba', ch, i, t, 0.6, 12); } else s.tune('silly', 'marimba', b, i, t);
      if (sec === 2) s.tune('silly', 'whistle', b, i, t, 0.45);
    } },
  moody: { bpm: 80, vol: 1.5, swing: 0.6, bars: 4, keyCut: 2200, crackle: 1, inst: ['rhodes', 'bass', 'whistle', 'crackle'],   // sad cutscene shots: homeless in the rain
    step(s, bar, i, t) { const ch = s.chord(PROG.moody, bar, i); s.comp([[0, 15]], ch, i, t); if (i === 0) s.note('bass', ch.r, t, s.len16 * 13, 0.6, 'bass'); s.tune('lonely', 'whistle', bar, i, t, 0.85); } },
};

// ───────────────────────────────────────── rendering ─────────────────────────────────────────

const bank = new Map();                                                // key → AudioBuffer[]
const queue = []; const jobs = new Map(); let pumping = false;

function post(buf, { l, raw, isInst }) {                               // fade the tail, remove DC, set the level
  const chs = []; for (let c = 0; c < buf.numberOfChannels; c++) chs.push(buf.getChannelData(c));
  const n = buf.length, fade = Math.min(n >> 2, Math.round(SR * 0.012)); let peak = 0, loud = 0; const win = Math.min(n, Math.round(SR * 0.05));
  for (const d of chs) {
    let x1 = 0, y1 = 0, h1 = 0, hx = 0, acc = 0, cnt = 0;
    for (let i = 0; i < n; i++) {
      if (!raw && i > n - fade) d[i] *= (n - i) / fade;
      const x = d[i]; y1 = x - x1 + 0.9995 * y1; x1 = x; d[i] = y1;    // DC blocker
      const a = Math.abs(y1); if (a > peak) peak = a;
      h1 = 0.972 * (h1 + y1 - hx); hx = y1; acc += h1 * h1; if (++cnt === win) { loud = Math.max(loud, acc / win); acc = 0; cnt = 0; }
    }
    if (cnt > win / 4) loud = Math.max(loud, acc / cnt);
  }
  if (!(peak > 0)) return buf;
  let g = isInst ? 0.9 / peak : db(l) / Math.sqrt(loud || 1e-9), ceil = 0.86;
  for (const d of chs) for (let i = 0; i < n; i++) { const x = d[i] * g, a = Math.abs(x); d[i] = a <= 0.6 ? x : Math.sign(x) * (0.6 + (ceil - 0.6) * Math.tanh((a - 0.6) / (ceil - 0.6))); }
  if (raw) return buf;
  let e = n; const quiet = d => Math.abs(d[e - 1]) < 0.0006; while (e > 256 && chs.every(quiet)) e--;       // drop inaudible tails to save memory
  if (e > n * 0.92) return buf; const o = newBuf(chs.length, e); chs.forEach((d, c) => o.copyToChannel(d.subarray(0, e), c)); return o;
}
async function render(def, key, i, midi) {
  const OAC = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  const oc = new OAC(def.st ? 2 : 1, Math.ceil(def.d * SR), SR); let h = 17; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const k = new Kit(oc, rng(h + i * 101)), isInst = key[0] === '@';
  k.out.gain.value = 0.5; if (isInst) def.r(k, midi ? hz(midi) : 0, i); else def.r(k, i);
  return post(await oc.startRendering(), { l: def.l, raw: def.raw, isInst });
}
const defOf = key => (key[0] === '@' ? INST[key.slice(1)] : SFX[key]);
/** Render a sound (once). urgent puts it first in line. Resolves with its buffers. */
function need(key, urgent) {
  if (bank.has(key)) return Promise.resolve(bank.get(key));
  let j = jobs.get(key);
  if (!j) { j = { key }; j.p = new Promise(r => { j.done = r; }); jobs.set(key, j); queue.push(j); }
  if (urgent) { const x = queue.indexOf(j); if (x > 0) { queue.splice(x, 1); queue.unshift(j); } }
  if (!pumping) { pumping = true; setTimeout(pump, 0); }
  return j.p;
}
async function pump() {
  while (queue.length) {
    const j = queue.shift(), def = defOf(j.key), out = [];
    try { const n = def.notes ? def.notes.length : def.v || 1; for (let i = 0; i < n; i++) out.push(await render(def, j.key, i, def.notes && def.notes[i])); } catch (e) { /* unsupported: stay silent */ }
    bank.set(j.key, out); jobs.delete(j.key); j.done(out);
  }
  pumping = false;
}
const needMode = (mode, urgent) => Promise.all(MODES[mode].inst.slice().reverse().map(n => need('@' + n, urgent)));
function warm() {                                                      // most wanted first
  if (!(globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext) || typeof AudioBuffer === 'undefined') return;
  for (const n of ['tap', '_flick', '_ding', 'click', 'grow', 'harvest', 'explosion', 'buy', 'whoosh', 'pop']) need(n);
  for (const m of ['cutscene', 'moody', 'street', 'fever']) for (const n of MODES[m].inst) need('@' + n);
  for (const n in SFX) if (SFX[n].r) need(n);
  for (const m of ['cop', 'boss', 'lab']) for (const n of MODES[m].inst) need('@' + n);
}

// ───────────────────────────────────────── mixer graph ─────────────────────────────────────────

const MUSIC_VOL = 0.72, SFX_VOL = 1;
function makeGraph(ctx) {
  const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  const clip = ctx.createWaveShaper(), n = 2049, c = new Float32Array(n);   // hard guarantee: output never reaches ±1
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.26 * Math.tanh((a - 0.7) / 0.26)); }
  clip.curve = c; clip.connect(ctx.destination);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -9; comp.knee.value = 6; comp.ratio.value = 14; comp.attack.value = 0.003; comp.release.value = 0.16;
  comp.connect(G(0.66, clip));                                         // undo the browser's automatic make-up gain
  const master = G(1, comp), sfx = G(SFX_VOL, master), music = G(MUSIC_VOL, master), duck = G(1, music);
  return { ctx, master, sfx, music, duck, out: clip };
}

/** One buffer, one gain, optional pan. Returns the source. */
function voice(ctx, buf, to, t, vol, rate, pan) {
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g);
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.gain.value = vol * 1.35; g.connect(p); p.connect(to); } else g.connect(to);
  s.onended = () => g.disconnect(); s.start(t); return { s, g };
}

// ───────────────────────────────────────── effects player ─────────────────────────────────────────

const MAX_VOICES = 24;
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];                             // Ab major pentatonic: always in key
class Player {
  constructor(graph) { this.g = graph; this.live = []; this.last = {}; this.rr = {}; this.dropped = 0; }
  sfx(name, opts, clock) {
    const def = SFX[name]; if (!def) return false; const o = opts || {};
    if (clock - (this.last[name] ?? -1e9) < def.gap) return false; this.last[name] = clock;
    const t = this.g.ctx.currentTime + clamp(+o.delay || 0, 0, 10);
    if (def.layers) {
      const c = clamp(+o.combo || 0, 0, 1), k = this.rr[name] = (this.rr[name] || 0) + 1;
      let st = Math.round(c * 6); if (c > 0.3 && k % 4 === 3) st = Math.min(7, st + 1);      // little trill keeps a held combo alive
      this.fire('_flick', o, t, 1 - c * 0.15, 0); this.fire('_ding', o, t, 0.72 + c * 0.28, PENTA[st]);
    } else this.fire(name, o, t, 1, name === 'tap' || name === 'grow' ? (+o.combo || 0) * 3 : name === 'combo' || name === 'crit' ? PENTA[Math.round(clamp(+o.combo || 0, 0, 1) * (name === 'crit' ? 2 : 5))] : 0);
    if (def.duck) { const p = this.g.duck.gain, [lv, s] = def.duck; p.cancelScheduledValues(t); p.setTargetAtTime(lv, t, 0.025); p.setTargetAtTime(1, t + s, 0.3); }
    return true;
  }
  fire(key, o, t, vol, semi) {
    const bufs = bank.get(key), asked = now();
    if (!bufs) { need(key, true).then(() => { if (now() - asked < 200 && this.g.ctx.state !== 'closed') this.play(key, o, Math.max(t, this.g.ctx.currentTime), vol, semi); }); return; }
    this.play(key, o, t, vol, semi);
  }
  play(key, o, t, vol, semi) {
    const bufs = bank.get(key), def = SFX[key]; if (!bufs || !bufs.length) return;
    const p = def.p || 0, ct = this.g.ctx.currentTime; this.live = this.live.filter(v => v.end > ct);
    if (this.live.length >= MAX_VOICES) {                              // steal the least important, oldest voice
      let w = 0; for (let i = 1; i < this.live.length; i++) if (this.live[i].p < this.live[w].p) w = i;
      if (this.live[w].p > p) { this.dropped++; return; }
      const [v] = this.live.splice(w, 1); v.g.gain.setTargetAtTime(0, ct, 0.006); try { v.s.stop(ct + 0.04); } catch (e) { /* already over */ }
    }
    let i = this.rr[key] = ((this.rr[key] ?? -1) + 1 + (bufs.length > 3 && Math.random() < 0.3 ? 1 : 0)) % bufs.length;
    const cents = (Math.random() * 2 - 1) * (def.j || 0), rate = Math.pow(2, (semi + (+o.pitch || 0) + clamp(+o.speed || 0, 0, 1) * 5 + cents / 100) / 12), buf = bufs[i];
    const v = voice(this.g.ctx, buf, this.g.sfx, t, vol * clamp(o.vol ?? 1, 0, 1.5) * (p ? 1 : 0.86 + Math.random() * 0.22), clamp(rate, 0.25, 4), o.pan !== undefined ? clamp(+o.pan || 0, -1, 1) : def.st ? 0 : (Math.random() - 0.5) * 0.24);
    v.end = t + buf.duration / rate; v.p = p; this.live.push(v);
  }
}

// ───────────────────────────────────────── sequencer ─────────────────────────────────────────

class Session {
  constructor(graph, mode, t0, bar = 0, seed = Date.now() & 0xffff) {
    const ctx = this.ctx = graph.ctx, m = this.m = MODES[mode]; this.mode = mode; this.t0 = this.next = t0; this.bar = bar; this.i = 0; this.pass = 0; this.rnd = rng(seed + 1); this.rr = {}; this.log = null;
    this.len16 = 60 / m.bpm / 4; this.beat = 60 / m.bpm;
    const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    this.bus = G(0, graph.duck); this.bus.gain.setValueAtTime(0, t0 - 0.02 > 0 ? t0 - 0.02 : 0); this.bus.gain.linearRampToValueAtTime(m.vol || 1, t0 + 0.012);
    const lp = this.lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = m.keyCut; lp.Q.value = 0.3; lp.connect(this.bus);
    this.ch = { drums: G(1, this.bus), bass: G(1, this.bus), keys: G(1, lp), lead: G(1, this.bus) };
    const dl = ctx.createDelay(1), fb = G(0.3, dl), el = ctx.createBiquadFilter(); dl.delayTime.value = this.len16 * 3; el.type = 'lowpass'; el.frequency.value = 2400;   // dotted 8th echo
    this.ch.lead.connect(dl); dl.connect(el); el.connect(fb); el.connect(G(0.26, this.bus));
    this.wow = ctx.createOscillator(); this.wow.frequency.value = 0.55; this.wowG = ctx.createGain(); this.wowG.gain.value = m.crackle ? 7 : 2; this.wow.connect(this.wowG); this.wow.start(t0);
    this.loops = [this.wow];
    if (m.crackle) { const b = bank.get('@crackle'); if (b && b[0]) { const s = ctx.createBufferSource(); s.buffer = b[0]; s.loop = true; s.connect(G(INST.crackle.g * 1.6, this.bus)); s.start(t0); this.loops.push(s); } }
  }
  step() {                                                             // schedule one 16th, advance
    const m = this.m, sw = this.i & 1 ? (m.swing - 0.5) * 2 * this.len16 : 0; m.step(this, this.bar, this.i, this.next + sw); this.skip();
  }
  skip() { this.next += this.len16; if (++this.i === 16) { this.i = 0; if (++this.bar >= this.m.bars) { this.bar = 0; this.pass++; } } }
  end(t, tc) {
    const p = this.bus.gain; p.cancelScheduledValues(t); p.setTargetAtTime(0, t, tc); this.dead = true;
    for (const l of this.loops) try { l.stop(t + tc * 7); } catch (e) { /* fine */ }
    setTimeout(() => { try { this.bus.disconnect(); this.wowG.disconnect(); } catch (e) { /* fine */ } }, (t - this.ctx.currentTime + tc * 8) * 1000 + 200);
  }
  // ── what patterns can call ──
  hit(name, t, vel, bus = 'drums') { const b = bank.get('@' + name); if (!b || !b.length) return; const i = this.rr[name] = ((this.rr[name] ?? -1) + 1) % b.length, d = INST[name];
    voice(this.ctx, b[i], this.ch[bus], t, d.g * vel * (0.92 + this.rnd() * 0.16), 0.985 + this.rnd() * 0.03);
    if (name === 'kick' && this.m.pump) { const p = this.ch.keys.gain; p.setTargetAtTime(0.45, t, 0.008); p.setTargetAtTime(1, t + 0.07, 0.07); }
  }
  row(pat, name, i, t, vol = 1) { const v = VEL[pat[i]]; if (v) this.hit(name, t + (v < 1 ? this.rnd() * 0.006 : 0), v * vol); }
  note(name, midi, t, len, vel, bus) {
    const d = INST[name], b = bank.get('@' + name); if (this.log) this.log.push({ name, midi, t, len, bar: this.bar, i: this.i, bus }); if (!b || !b.length) return;
    let k = 0; for (let j = 1; j < d.notes.length; j++) if (Math.abs(d.notes[j] - midi) < Math.abs(d.notes[k] - midi)) k = j;
    const v = voice(this.ctx, b[k], this.ch[bus], t, d.g * vel * (0.94 + this.rnd() * 0.12), Math.pow(2, (midi - d.notes[k]) / 12));
    if (v.s.detune && bus !== 'drums' && bus !== 'bass') { this.wowG.connect(v.s.detune); v.s.onended = () => { v.g.disconnect(); try { this.wowG.disconnect(v.s.detune); } catch (e) { /* session already gone */ } }; }
    if (len < d.d) { v.g.gain.setTargetAtTime(0, t + len, 0.045); v.s.stop(t + len + 0.35); }
  }
  chord(prog, bar, i) { const c = prog[bar & 3]; return CHORDS[Array.isArray(c) ? c[i >> 3] : c]; }
  comp(pat, ch, i, t, vel = 1) {
    for (const [st, len] of pat) if (st === i) ch.v.forEach((m, n) => this.note('rhodes', m, t + n * 0.009 + this.rnd() * 0.004, len * this.len16, vel * (st ? 0.72 : 1) * (n === ch.v.length - 1 ? 1.1 : 0.9), 'keys'));
  }
  bassline(pat, prog, bar, i, t, vel = 1) {
    for (const [st, what, len] of pat) if (st === i) {
      const r = this.chord(prog, bar, i).r, nx = this.chord(prog, i >= 8 ? bar + 1 : bar, i >= 8 ? 0 : 8).r; let m = r;
      if (what === '5') m = r === 31 ? r + 6 : r > 34 ? r - 5 : r + 7; else if (what === 'o') m = r + 12 > 44 ? r : r + 12; else if (what === 'a') { const dir = nx > r ? -1 : 1; m = nx + dir; while (!SCALE.includes(m % 12)) m += dir; if (nx === r) m = r; }
      this.note('bass', m, t, len * this.len16 * 0.95, vel * (st ? 0.85 : 1), 'bass');
    }
  }
  tune(name, inst, b, i, t, vel = 1, up = 0) { for (const [bb, st, m, len] of TUNES[name].n) if (bb === b && st === i) this.note(inst, m + up, t, len * this.len16 * 0.96, vel * (st % 4 ? 0.88 : 1), 'lead'); }
  arp(pat, inst, ch, i, t, vel, up) { for (const [st, n] of pat) if (st === i) this.note(inst, ch.v[n % 4] + up + (n > 3 ? 12 : 0), t, 1, vel, 'lead'); }
}

// ───────────────────────────────────────── public object ─────────────────────────────────────────

const LOOKAHEAD = 0.35, TICK = 70;
const nextBar = {};                                                    // where each song picks up again, so short visits don't always repeat the same bars
let ctx = null, graph = null, player = null, session = null, timer = 0, want = 'none', soundOn = true, musicOn = true, paused = false, wakeAt = -1e9, token = 0;
const hidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden';
const safe = fn => (...a) => { try { return fn(...a); } catch (e) { return undefined; } };       // audio must never break the game

function wake() { if (!ctx || paused || hidden() || ctx.state === 'closed') return; if (ctx.state !== 'running') { wakeAt = now(); const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } startTimer(); }
function sleep() { stopTimer(); if (ctx && ctx.state === 'running') { const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); } }
function startTimer() { if (!timer && session && !paused && !hidden()) timer = setInterval(safe(tick), TICK); }
function stopTimer() { if (timer) { clearInterval(timer); timer = 0; } }
function tick() {
  if (!session || !ctx || ctx.state !== 'running') return; const t = ctx.currentTime;
  while (session.next < t - 0.02) session.skip();                      // late (jank or a throttled timer): drop missed notes, keep the beat
  while (session.next < t + LOOKAHEAD) session.step();
}
function endSession(t, tc) { if (!session) return; if (session.mode !== 'boss') nextBar[session.mode] = ((session.bar >> 2) + 1) * 4 % session.m.bars; session.end(t, tc); session = null; }
function apply() {                                                     // make what is playing match what is wanted
  if (!ctx) return; const mode = musicOn && MODES[want] ? want : 'none', my = ++token;
  if (mode === 'none') { endSession(ctx.currentTime, 0.12); stopTimer(); return; }
  if (session && session.mode === mode) return;
  needMode(mode, true).then(safe(() => {
    if (my !== token || !ctx) return; const t = ctx.currentTime + 0.06; let at = t;
    if (session) { at = session.t0 + Math.max(0, Math.ceil((t - session.t0) / session.beat)) * session.beat; if (at - t > 1) at = t; endSession(at, 0.11); }     // next beat of the current song
    session = new Session(graph, mode, at, nextBar[mode] || 0); wake(); startTimer(); tick();
  }));
}

export const audio = {
  unlock: safe(() => {
    if (!ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
      ctx = new AC({ latencyHint: 'interactive' }); graph = makeGraph(ctx); player = new Player(graph); graph.sfx.gain.value = soundOn ? SFX_VOL : 0;
      const s = ctx.createBufferSource(); s.buffer = newBuf(1, 64); s.connect(ctx.destination); s.start();
      ctx.onstatechange = safe(() => { if (ctx.state === 'running') tick(); });
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', safe(() => (hidden() ? sleep() : wake())));
      wakeAt = now(); warm(); wake(); apply();
    } else wake();
  }),
  sfx: safe((name, opts) => {
    if (!ctx || !soundOn || paused || hidden()) return;
    if (ctx.state !== 'running') { wake(); if (now() - wakeAt > 400) return; }   // never pile up sounds while suspended
    player.sfx(name, opts, now());
  }),
  music: safe(mode => { mode = MODES[mode] ? mode : 'none'; if (mode === want && (session || mode === 'none')) return; want = mode; apply(); }),
  setSound: safe(b => { soundOn = !!b; if (graph) graph.sfx.gain.setTargetAtTime(soundOn ? SFX_VOL : 0, ctx.currentTime, 0.015); }),
  setMusic: safe(b => { if (musicOn === !!b) return; musicOn = !!b; apply(); }),
  pause: safe(() => { paused = true; sleep(); }),
  resume: safe(() => { paused = false; wake(); }),
};

/** For tools/audio-check.mjs only. */
export const _test = {
  need, bank, render, makeGraph, Player, Session, MAX_VOICES, SR, INST, PROG, needMode,
  state: () => ({ ctx: ctx && ctx.state, mode: session && session.mode, bar: session && session.bar, next: session && session.next, time: ctx && ctx.currentTime, voices: player ? player.live.length : 0, timer: !!timer, graph, want }),
};

if (typeof window !== 'undefined') setTimeout(safe(warm), 0);          // start cooking sounds before the first tap
