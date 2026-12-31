// Audio test: node tools/audio-check.mjs [--wav outDir] [--fast]
// Loads web/js/audio.js in Chromium, plays everything through the real mixer, measures it, checks the harmony,
// then exercises the live API (unlock, rapid taps, mode switches, pause/resume, tab hidden). Exits 1 on any failure.
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'web');
const args = process.argv.slice(2), wavDir = args.includes('--wav') ? args[args.indexOf('--wav') + 1] : null, fast = args.includes('--fast');

const NAMES = 'tap sell crit bignote combo fever_start fever_end grow harvest ripe plant buy buy_big milestone unlock nocash customer_happy customer_in boss_in boss_win boss_lose cop_in cop_warn hide busted smooth lamp_on lamp_off lamp_warn lamp_pop pigeon crate_shake crate_open rare legend quest cash_big mix_drop mix_stir mix_done discover market_up market_dump prestige click tab explosion whoosh rain sad pop sting'.split(' ');
const MODES = 'street fever boss cop cutscene moody lab'.split(' ');
const fails = []; const check = (ok, msg) => { if (!ok) { fails.push(msg); console.log('  FAIL', msg); } };

const server = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x').pathname; if (u === '/__audio') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><link rel="icon" href="data:,"><title>audio</title>'); }
  const f = path.normalize(path.join(root, u)); if (!f.startsWith(root) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream'); r.end(fs.readFileSync(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] }), page = await browser.newPage();
const errors = []; page.on('console', m => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); }); page.on('pageerror', e => errors.push(String(e)));
await page.goto(`http://127.0.0.1:${server.address().port}/__audio`);

// ── before unlock nothing may throw ──
await page.evaluate(async () => {
  const m = window.m = await import('/js/audio.js'); const a = m.audio;
  a.sfx('tap'); a.sfx('nope'); a.sfx(); a.music('none'); a.pause(); a.resume(); a.setSound(false); a.setSound(true); a.setMusic(false); a.setMusic(true);
  const T = m._test, SR = T.SR;
  window.stats = buf => {
    const n = buf.length, ch = []; for (let c = 0; c < buf.numberOfChannels; c++) ch.push(buf.getChannelData(c));
    let peak = 0, sum = 0, bad = 0, dc = 0, jump = 0; for (const d of ch) for (let i = 0; i < n; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; sum += d[i] * d[i]; dc += d[i]; if (!Number.isFinite(d[i])) bad++; }
    const mono = new Float32Array(n); for (const d of ch) for (let i = 0; i < n; i++) mono[i] += d[i] / ch.length;
    const W = 2205, env = [], loud = []; let h = 0, x = 0; for (let w = 0; w + W <= n; w += W) { let e = 0, l = 0; for (let i = w; i < w + W; i++) { e += mono[i] ** 2; h = 0.972 * (h + mono[i] - x); x = mono[i]; l += h * h; } env.push(Math.sqrt(e / W)); loud.push(Math.sqrt(l / W)); }
    const mx = Math.max(...env), len = (env.length - [...env].reverse().findIndex(v => v > mx * 0.03)) * 0.05, dB = v => +(20 * Math.log10(v + 1e-9)).toFixed(1);
    // spectrum: averaged power in bands
    const N = 4096, bands = [0, 120, 350, 1000, 3000, 8000, 22050], pw = new Array(6).fill(0); let cen = 0, tot = 0;
    const hop = Math.max(N, Math.floor(n / 24)); for (let s = 0; s + 64 < n; s += hop) { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N && s + i < n; i++) re[i] = mono[s + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * (s ? i : i / 2 + N / 2) / N)); fft(re, im); for (let k = 1; k < N / 2; k++) { const f = k * SR / N, p = re[k] ** 2 + im[k] ** 2; tot += p; cen += p * f; for (let b = 0; b < 6; b++) if (f >= bands[b] && f < bands[b + 1]) pw[b] += p; } }
    return { peak: +peak.toFixed(3), rms: dB(Math.sqrt(sum / n / ch.length)), wr: dB(Math.sqrt(loud.reduce((a, v) => a + v * v, 0) / loud.length)), loud: dB(Math.max(...loud)), gaps: env.filter(v => v < 0.0008).length / env.length, len: +len.toFixed(2), cen: Math.round(cen / tot), bands: pw.map(p => Math.round(100 * p / tot)), bad, dc: Math.abs(dc / n), env };
  };
  window.fft = (re, im) => { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let l = 2; l <= n; l <<= 1) { const a = -2 * Math.PI / l; for (let i = 0; i < n; i += l) for (let k = 0; k < l / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), p = i + k, q = p + l / 2, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } } };
  window.pcm = buf => { const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, o = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { o[i * 2] = L[i] * 32767; o[i * 2 + 1] = R[i] * 32767; } let s = ''; const b = new Uint8Array(o.buffer); for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
  window.mix = (sec, fn) => { const oc = new OfflineAudioContext(2, Math.ceil(sec * SR), SR), g = T.makeGraph(oc); fn(oc, g); return oc.startRendering(); };
  window.schedule = (g, mode, sec, bar = 0) => { const s = new T.Session(g, mode, 0.05, bar, 5); s.log = []; while (s.next < sec) s.step(); return s; };
});
const saveWav = (name, b64) => { if (!wavDir) return; fs.mkdirSync(wavDir, { recursive: true }); const d = Buffer.from(b64, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); fs.writeFileSync(path.join(wavDir, name + '.wav'), Buffer.concat([h, d])); };
const row = (n, s) => console.log(`${n.padEnd(17)} peak ${String(s.peak).padEnd(6)} rms ${String(s.rms).padEnd(6)} w-rms ${String(s.wr).padEnd(6)} loud ${String(s.loud).padEnd(6)} len ${String(s.len).padEnd(5)} centroid ${String(s.cen).padEnd(5)} bands% ${s.bands.join(' ')}`);

// ── effects, through the mixer ──
console.log('── effects (bands: <120 <350 <1k <3k <8k >8k Hz)');
const have = await page.evaluate(() => Object.keys(m.SFX)); for (const n of NAMES) check(have.includes(n), `missing sfx ${n}`);
for (const n of NAMES) for (const combo of n === 'sell' ? [0, 1] : [0]) {
  const s = await page.evaluate(async ([n, combo, wav]) => {
    const def = m.SFX[n], keys = def.layers || [n]; for (const k of keys) await m._test.need(k, true);
    const d = Math.max(...keys.map(k => m.SFX[k].d)), buf = await mix(d + 0.2, (oc, g) => new m._test.Player(g).sfx(n, { combo, delay: 0.1 }, 0));
    const v = keys.flatMap(k => m._test.bank.get(k)), a = v[0].getChannelData(0), b = v[1] && v[1].getChannelData(0); let diff = 0; if (b) for (let i = 0; i < Math.min(4000, a.length, b.length); i++) diff += Math.abs(a[i] - b[i]);
    return { ...stats(buf), want: def.l, vars: v.length, diff, pcm: wav ? pcm(buf) : '' };
  }, [n, combo, !!wavDir]);
  row(n + (combo ? '+combo' : ''), s); saveWav('sfx_' + n + (combo ? '_combo' : ''), s.pcm);
  check(!s.bad, `${n}: NaN`); check(s.peak < 1 && s.peak > 0.02, `${n}: peak ${s.peak}`); check(s.loud > -38 && s.loud < -9, `${n}: loudness ${s.loud}`); check(s.dc < 0.004, `${n}: DC ${s.dc}`); check(s.vars < 2 || s.diff > 1, `${n}: variants identical`);
}
// ── music ──
console.log('── music');
const theory = await page.evaluate(() => {                              // melodies and bass against the chords
  const out = [], { CHORDS, TUNES, _test: { PROG } } = m;
  for (const [n, c] of Object.entries(CHORDS)) for (const x of c.v) if (((x - c.r) % 12 + 12) % 12 === 11 && !/maj/.test(n)) out.push(`${n}: major 7th in a non-maj chord`);
  for (const [n, t] of Object.entries(TUNES)) { let prev = -1; for (const [b, st, mid, len] of t.n) { const c0 = PROG[t.over][b], name = Array.isArray(c0) ? c0[st >> 3] : c0, c = CHORDS[name], pcs = [c.r, ...c.v].map(x => x % 12), pc = mid % 12;
    if (b * 16 + st < prev) out.push(`${n}: overlapping note at ${b}.${st}`); prev = b * 16 + st + len;
    const inChord = pcs.includes(pc), clash = pcs.includes((pc + 11) % 12), strong = len >= 3 && st % 4 === 0; if (!inChord && clash && strong && !/C7/.test(name)) out.push(`${n}: ${mid} at bar ${b} step ${st} rubs a semitone above ${name}`);
    if (![5, 7, 8, 10, 0, 1, 3].includes(pc) && !inChord && len > 2) out.push(`${n}: ${mid} at bar ${b} step ${st} is out of key and not in ${name}`); } }
  return out;
});
theory.forEach(t => check(false, 'theory ' + t));
for (const mode of MODES) {
  const s = await page.evaluate(async ([mode, wav, fast]) => {
    await m._test.needMode(mode, true); const M = m.MODES[mode], sec = Math.min(fast ? 12 : 999, M.bars * 240 / M.bpm) + 0.05; let ses;
    const buf = await mix(sec, (oc, g) => { ses = schedule(g, mode, sec); }), st = stats(buf);
    const bars = []; const bl = 240 / M.bpm / 0.05; for (let b = 0; b * bl + bl <= st.env.length + 1; b++) { const e = st.env.slice(Math.round(b * bl), Math.round(b * bl + bl)); bars.push(Math.round(20 * Math.log10(Math.sqrt(e.reduce((a, v) => a + v * v, 0) / e.length) + 1e-9))); }
    const clash = {}; for (const n of ses.log) if (n.bus === 'bass' && n.i === 0) { /* downbeat bass must not rub; C is exempt, its flat 9 is the point */ const c = ses.log.filter(x => x.bar === n.bar && x.i === 0 && x.bus === 'keys').map(x => x.midi % 12); if (n.midi % 12 !== 0 && c.some(x => (x - n.midi % 12 + 12) % 12 === 1)) clash[n.bar] = n.midi; }
    const rng = {}; for (const n of ses.log) { const r = rng[n.name] ||= [999, 0, 0]; r[0] = Math.min(r[0], n.midi); r[1] = Math.max(r[1], n.midi); r[2]++; }
    const t2 = performance.now(); await mix(10, (oc, g) => schedule(g, mode, 10, 4 % M.bars)); const x = Math.round(1e4 / (performance.now() - t2));
    return { ...st, env: 0, bars, clash, rng, x, pcm: wav ? pcm(buf) : '' };
  }, [mode, !!wavDir, fast]);
  row(mode, s); console.log(`  bars dB ${s.bars.join(' ')}\n  notes ${Object.entries(s.rng).map(([k, v]) => `${k} ${v[0]}-${v[1]}×${v[2]}`).join(', ')}  render ${s.x}× realtime`); saveWav('music_' + mode, s.pcm);
  check(!s.bad && s.peak < 1 && s.peak > 0.1, `${mode}: peak ${s.peak}`); check(s.rms > -30 && s.rms < -13, `${mode}: rms ${s.rms}`); check(s.gaps < 0.05, `${mode}: ${(s.gaps * 100) | 0}% silent`); check(s.bands[0] < 80, `${mode}: too much sub`); check(!Object.keys(s.clash).length, `${mode}: bass clash ${JSON.stringify(s.clash)}`); check(s.x > 8, `${mode}: slow render ${s.x}×`);
}
// ── worst case: fever music and everything going off at once ──
const st = await page.evaluate(async () => {
  await Promise.all(m._test.INST ? [m._test.needMode('fever', true)] : []); let p; const buf = await mix(6, (oc, g) => { schedule(g, 'fever', 6); p = new m._test.Player(g); for (const n of Object.keys(m.SFX)) p.sfx(n, { delay: 0.5 }, 0); for (let i = 0; i < 40; i++) { p.last = {}; p.sfx(i % 6 ? 'sell' : 'crit', { combo: 1, delay: 2.5 + i * 0.05 }, 0); } });
  return { ...stats(buf), voices: p.live.length };
});
row('STRESS', st); check(st.peak < 1, `stress clips: ${st.peak}`); check(st.voices <= 24, `too many voices ${st.voices}`);

// ── live ──
console.log('── live');
await page.mouse.click(10, 10); await page.evaluate(() => m.audio.unlock()); await page.waitForTimeout(300);
const S = () => page.evaluate(() => { const s = m._test.state(); delete s.graph; return s; });
await page.evaluate(() => { const g = m._test.state().graph, an = g.ctx.createAnalyser(); an.fftSize = 2048; g.out.connect(an); const d = new Float32Array(2048); window.live = { peak: 0, vmax: 0, rms: 0 }; setInterval(() => { an.getFloatTimeDomainData(d); let e = 0; for (const x of d) { live.peak = Math.max(live.peak, Math.abs(x)); e += x * x; } live.rms = Math.sqrt(e / 2048); live.vmax = Math.max(live.vmax, m._test.state().voices); }, 15); });
check((await S()).ctx === 'running', 'context not running after unlock');
for (const mode of [...MODES, 'street']) { await page.evaluate(x => m.audio.music(x), mode); await page.waitForTimeout(1300); const s = await S(); check(s.mode === mode, `live mode ${mode} is ${s.mode}`); check(s.next > s.time, `${mode}: scheduler is behind`); check(await page.evaluate(() => live.rms) > 0.001 || mode === 'cutscene', `${mode}: silent`); }
await page.evaluate(async names => { for (const n of names) { m.audio.sfx(n, { combo: Math.random() }); await new Promise(r => setTimeout(r, 25)); } for (let i = 0; i < 150; i++) { m.audio.sfx('sell', { combo: i / 150 }); m.audio.sfx('tap'); if (i % 9 === 0) m.audio.sfx('crit'); await new Promise(r => setTimeout(r, 12)); } for (const x of ['fever', 'cop', 'none', 'boss', 'street', 'garbage', 'lab', 'street']) m.audio.music(x); m.audio.sfx('doesnotexist', null); m.audio.sfx('sell', { combo: NaN, vol: 'x' }); }, NAMES);
await page.waitForTimeout(1500); let s = await S(); check(s.mode === 'street', `after rapid switching: ${s.mode}`); const lv = await page.evaluate(() => live); console.log('  live peak', lv.peak.toFixed(3), 'max voices', lv.vmax); check(lv.peak < 1, 'live clip'); check(lv.vmax <= 24, 'voices ' + lv.vmax);
await page.evaluate(() => m.audio.pause()); await page.waitForTimeout(300); s = await S(); check(s.ctx === 'suspended' && !s.timer, 'pause'); await page.evaluate(() => { for (let i = 0; i < 50; i++) m.audio.sfx('tap'); }); check((await S()).ctx === 'suspended', 'sfx woke a paused context');
await page.evaluate(() => m.audio.resume()); await page.waitForTimeout(400); s = await S(); check(s.ctx === 'running' && s.timer && s.next > s.time, 'resume');
const vis = v => page.evaluate(v => { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);
await vis('hidden'); await page.waitForTimeout(300); check((await S()).ctx === 'suspended', 'hidden tab keeps playing'); await vis('visible'); await page.waitForTimeout(400); check((await S()).ctx === 'running', 'did not come back from hidden');
await page.evaluate(() => { const t = performance.now(); while (performance.now() - t < 1200); }); await page.waitForTimeout(200); s = await S(); check(s.next > s.time, 'did not recover from jank');
await page.evaluate(() => m.audio.setMusic(false)); await page.waitForTimeout(1500); s = await S(); check(!s.mode && !s.timer, 'setMusic(false)'); const q = await page.evaluate(() => live.rms); check(q < 0.001, 'music still audible when off ' + q);
await page.evaluate(() => { m.audio.setSound(false); m.audio.sfx('explosion'); }); await page.waitForTimeout(300); check(await page.evaluate(() => live.rms) < 0.001, 'sound audible when off');
await page.evaluate(() => { m.audio.setMusic(true); m.audio.setSound(true); }); await page.waitForTimeout(1000); check((await S()).mode === 'street', 'setMusic(true)');
const mem = await page.evaluate(async () => { for (const n in m.SFX) if (m.SFX[n].r) await m._test.need(n); for (const x in m.MODES) await m._test.needMode(x); let b = 0; for (const l of m._test.bank.values()) for (const x of l) b += x.length * x.numberOfChannels * 4; return b / 1048576; }); console.log('  buffers', mem.toFixed(1), 'MB'); check(mem < 60, 'memory ' + mem);
check(!errors.length, 'console: ' + errors.join(' | '));
await browser.close(); server.close();
console.log(fails.length ? `\n${fails.length} FAILED` : '\nall audio checks passed'); process.exit(fails.length ? 1 : 0);
