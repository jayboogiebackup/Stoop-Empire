// THE MAP: the whole city on one long scroll. Every block is a dot on the road, every beaten boss is a corner that
// fills with cash, homes are chapters, the rest is under fog.
// createMap(ui) -> { node, open(), close(), back(), update(), dot(), on }   Mount node inside #ui once. back() steps out one level.
// One camera transform moves the world; nothing here reads layout while it moves, and nothing runs while it rests.
import { el, q, text, html, cls, show, prop, svg, button, press, anim, bump, floater, releaseAll } from './dom.js';
import { register, get, has, dataUri } from '../sprites.js';
import { fmt, money, T } from '../engine.js';
import { HIDEOUTS, DISTRICTS, DISTRICT_LOOP, STORY } from '../data.js';
import { HOMES_ART, MAP_ROAD, MAP_HOMES } from '../art/homes.js';

const W = HOMES_ART.map_city.w, H = HOMES_ART.map_city.h, END = MAP_ROAD.length - 1; // map units; END = last drawn block (80)
const pt = p => Array.isArray(p) ? { x: p[0], y: p[1] } : p, ROAD = MAP_ROAD.map(pt), HOME = Object.fromEntries(Object.entries(MAP_HOMES).map(([k, p]) => [k, pt(p)]));
const COLORS = ['#ff8a2b', '#4fbf37', '#8f7bff', '#ff3d9a', '#2aa9e0', '#e0582f', '#17b3a0', '#e8a400'];
const WAS = ['Here you had one tin can.', 'Here you had one blanket.', 'Here you had a stain with a name.', 'Here you had a door. And a tap dancer.', 'Here you had nine locks.', 'Here you had the brightest windows in space.', 'Here you had an echo.', 'Here you had seventeen bathrooms.', 'Here you had a volcano.'];
const RASTER = 4.7e6; // pixels in the city image: just under 19 MB
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = k => k < .5 ? 4 * k * k * k : 1 - (2 - 2 * k) ** 3 / 2;
const distOf = b => Math.min(8, Math.floor((b - 1) / 10)); // 8 = past the end of the drawn road
const homeName = h => h.name.replace(/^The /, '');

// Boss faces are cropped out of the full sprites (x, y, size in sprite units). Painted bosses have small ready-made crops (mh_* in raster.js): the map would otherwise decode every full figure.
const CROP = { b1: [130, 78, 146], b2: [118, 68, 136], b3: [147, 86, 128], b4: [122, 80, 140], b5: [128, 88, 172], b6: [136, 100, 150], b7: [128, 82, 162], b8: [131, 92, 178], rival: [96, 66, 126] };
const crop = (src, id, [x, y, k]) => ({ [id]: { w: 100, h: 100, layers: [[src, 50 - x * 100 / k, 50 - y * 100 / k, 100 / k]] } });
const OWN = {
  mh_flag: { w: 60, h: 70, svg: '<path d="M12 66V6" stroke="#1d1030" stroke-width="11" stroke-linecap="round"/><path d="M12 64V8" stroke="#fff3d6" stroke-width="4" stroke-linecap="round"/><path d="M13 7h42l-9 14 9 15H13z" fill="#ffc21a" stroke="#1d1030" stroke-width="5" stroke-linejoin="round"/><path d="M20 28V15l6 5 5-8 5 8 5-5v13z" fill="#7a2fb8" stroke="#1d1030" stroke-width="3" stroke-linejoin="round"/>' },
  mh_play: { w: 60, h: 60, svg: '<path d="M20 12.500c0-3.500 3.500-5.500 6.500-3.800l22 16.500c3 2 3 6.500 0 8.500l-22 17.500c-3 1.700-6.500-.3-6.500-3.700z" fill="#fff3d6" stroke="#1d1030" stroke-width="6" stroke-linejoin="round"/>' },
  mh_me: { w: 60, h: 60, svg: '<g fill="none" stroke-linecap="round"><path d="M30 5v10M30 45v10M5 30h10M45 30h10" stroke="#1d1030" stroke-width="13"/><circle cx="30" cy="30" r="15" stroke="#1d1030" stroke-width="13"/><circle cx="30" cy="30" r="15" stroke="#fff3d6" stroke-width="5"/><path d="M30 5v10M30 45v10M5 30h10M45 30h10" stroke="#fff3d6" stroke-width="5"/></g><circle cx="30" cy="30" r="5" fill="#ff3d9a"/>' }
};

export function createMap(ui) {
  const { game, s, host, sfx, hap } = ui; let art = false;
  function loadArt() { if (art) return; art = true; register(Object.fromEntries(Object.entries({ ...OWN, ...HOMES_ART }).filter(([id, x]) => x?.svg && !has(id)))); // painted pictures that are already there stay
     me.innerHTML = svg('mh_me'); for (const id in CROP) for (const m of ['', '_mad']) if (has(id + m) && !has('mh_' + id + m)) register(crop(id + m, 'mh_' + id + m, CROP[id])); }

  // ---- fixed furniture ----------------------------------------------------------------------------
  const node = el('map'), view = el('mview'), world = el('mworld'), canvas = el('mcity', '', 'canvas'), road = el('mroad'), fogs = el('mfogs'), spots = el('mspots'), fx = el('mfx'); node.hidden = true;
  world.append(canvas, road, fogs, spots); view.append(world);
  const head = el('mtop', `<div class="mcash">${svg('ic_cash')}<b></b></div><div class="mprog"><b></b><span></span><i><u></u></i></div>`), cashB = q(head, '.mcash'), cashT = q(cashB, 'b'), prog = q(head, '.mprog'), pN = q(prog, 'b'), pV = q(prog, 'span'), pF = q(prog, 'u');
  head.append(button('mclose', svg('ic_close'), { tap: () => close() }));
  const foot = el('mfoot'), all = button('mall green', `<span>COLLECT ALL</span><b></b>`, { sfx: false, tap: () => collectAll() }), me = button('mme purple', '', { tap: () => goMe() }), card = el('mcard'); all.hidden = me.hidden = card.hidden = true;
  foot.append(me, all, card); node.append(view, head, foot, fx);

  // ---- camera ---------------------------------------------------------------------------------------
  let L = null, vw = 0, vh = 0, k = 1, follow = [], bottom = 0, top = 0, on = false, raf = 0, last = 0, key = '', rastered = 0, freeT = 0;
  const cam = { x: 0, y: 0, off: 0, v: 0 }, FS = 20;
  const lane = y => { const i = clamp(y / k / FS, 0, follow.length - 1.001), a = Math.floor(i); return (follow[a] + (follow[a + 1] - follow[a]) * (i - a)) * k; }; // where the road is, around screen centre y
  // The road swings across the city, so the view sways with it: just enough to keep every turn and every home in frame.
  function lanes() {
    const half = vw / k / 2, m = 58, aim = p => clamp(W / 2, p.x + m - half, Math.max(p.x + m - half, p.x - m + half)), P = [...Object.values(HOME), ...ROAD.filter((p, b) => b % 10 === 0)].map(p => ({ y: p.y, c: clamp(aim(p), half, W - half) })).sort((a, b) => a.y - b.y), raw = [], out = [];
    for (let y = 0; y <= H + 400; y += FS) { const j = P.findIndex(p => p.y > y); if (j < 1) { raw.push(P[j < 0 ? P.length - 1 : 0].c); continue; } const a = P[j - 1], b = P[j], t = (y - a.y) / (b.y - a.y); raw.push(a.c + (b.c - a.c) * t * t * (3 - 2 * t)); }
    for (let i = 0; i < raw.length; i++) { let sum = 0, n = 0; for (let d = -3; d <= 3; d++) { const v = raw[clamp(i + d, 0, raw.length - 1)], g = 4 - Math.abs(d); sum += v * g; n += g; } out.push(sum / n); } return out;
  }
  function place() {
    const base = lane(cam.y + vh / 2) - vw / 2, x = clamp(base + cam.off, 0, W * k - vw); cam.x = x;
    world.style.transform = `translate3d(${(-x).toFixed(2)}px,${(-cam.y).toFixed(2)}px,0)`; const h = here(); show(me, Math.abs(h.y - cam.y - vh / 2) > vh * .42 && !intro);
  }
  const limY = y => clamp(y, -top, bottom - vh), offFor = (x, y) => { const base = clamp(lane(y + vh / 2) - vw / 2, 0, W * k - vw), m = Math.min(90, vw * .24), d = x - base; return d < m ? d - m : d > vw - m ? d - vw + m : 0; };
  // Resting on yourself also tries to keep your home whole, if it is on screen and you stay in the picture.
  const homeOff = y => { const p = homeAt(HIDEOUTS[s.hideout].id), px = here().x, l = clamp(lane(y + vh / 2) - vw / 2, 0, W * k - vw); if (p.y * k < y + 90 || p.y * k > y + vh - 40) return 0; const d = p.x * k - l, r = 88 * k / 2 + 6, w = d < r ? d - r : d > vw - r ? d - vw + r : 0; return clamp(w, Math.min(0, px - l - vw + 60), Math.max(0, px - l - 60)); };
  let tween = null, intro = false;
  function goTo(x, y, ms = 420, done) { let ty = limY(y - vh / 2); if (bottom - vh - ty < 190 && y - bottom + vh > 170) ty = bottom - vh; const o = offFor(x, ty) + (x === here().x ? homeOff(ty) : 0); cam.v = 0; if (!ms) { cam.y = ty; cam.off = o; tween = null; place(); done?.(); return; } tween = { t: 0, ms, y0: cam.y, y1: ty, o0: cam.off, o1: o, done }; wake(); }
  const goMe = () => { const h = here(); goTo(h.x, h.y - 20, clamp(Math.abs(h.y - cam.y - vh / 2) * .5, 300, 800)); };
  const wake = () => { if (!raf && on) { last = performance.now(); raf = requestAnimationFrame(step); } };
  function step(t) {
    raf = 0; if (!on) return; const dt = Math.min(48, t - last) || 16; last = t; let more = false;
    if (tween) { const w = tween; w.t += dt; const e = ease(Math.min(1, w.t / w.ms)); cam.y = w.y0 + (w.y1 - w.y0) * e; cam.off = w.o0 + (w.o1 - w.o0) * e; w.step?.(); if (w.t >= w.ms) { tween = null; w.done?.(); } more = !!tween; }
    else if (!drag) {
      const lim = limY(cam.y); if (cam.y !== lim) { cam.v = 0; cam.y += (lim - cam.y) * (1 - .985 ** dt); if (Math.abs(cam.y - lim) < .4) cam.y = lim; more = true; }
      else if (Math.abs(cam.v) > .02) { cam.y += cam.v * dt; cam.v *= .9975 ** dt; cam.off *= .9992 ** dt; if (cam.y !== limY(cam.y)) cam.v *= .3; more = true; } else cam.v = 0;
    }
    place(); if (more) wake();
  }
  // One finger moves the city. Sideways drags peek left and right, flings glide.
  let drag = null, stopped = false, sinceCard = 0;
  view.addEventListener('pointerdown', e => {
    if (drag || e.button) return; stopped = Math.abs(cam.v) > .08 || (!!tween && !intro); if (intro) endIntro(); tween = null; cam.v = 0;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false, log: [[e.timeStamp, e.clientY]], node: e.target.closest('[data-b]') };
  });
  window.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 9) return; drag.moved = true; drag.x = e.clientX; drag.y = e.clientY; releaseAll(); }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; const out = cam.y !== limY(cam.y);
    cam.y -= dy * (out ? .35 : 1); const base = lane(cam.y + vh / 2) - vw / 2; cam.off = clamp(base + cam.off - dx, 0, W * k - vw) - base; sinceCard += Math.abs(dy); if (sinceCard > 160 && !card.hidden) hideCard();
    drag.log.push([e.timeStamp, e.clientY]); if (drag.log.length > 8) drag.log.shift(); wake();
  });
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.moved) { if (!d.node && !stopped && !card.hidden) hideCard(); wake(); return; }
    const from = d.log.find(p => e.timeStamp - p[0] < 90); cam.v = from && e.timeStamp - from[0] > 8 ? clamp(-(e.clientY - from[1]) / (e.timeStamp - from[0]), -4, 4) : 0; wake();
  };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  view.addEventListener('wheel', e => { tween = null; if (intro) endIntro(); cam.y = limY(cam.y + e.deltaY); wake(); }, { passive: true });

  // ---- the city image ---------------------------------------------------------------------------------
  async function raster() {
    clearTimeout(freeT); if (rastered) return; rastered = 1; const img = new Image(); img.src = dataUri('map_city'); try { await img.decode(); } catch { rastered = 0; return; } if (!rastered) return;
    const r = Math.min(Math.sqrt(RASTER / (W * H)), Math.max(1.25, k * Math.min(3, window.devicePixelRatio || 1))); canvas.width = Math.round(W * r); canvas.height = Math.round(H * r); canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height); cls(canvas, 'in', true);
  }
  const free = () => { rastered = 0; canvas.width = canvas.height = 1; cls(canvas, 'in', false); };

  // ---- laying out the world ----------------------------------------------------------------------------
  const at = b => ROAD[clamp(b, 0, END)], here = () => { const b = s.block; const p = b > END ? { x: 160, y: 290 } : b % 5 ? at(b) : { x: at(b - 1).x * .6 + at(b - 2).x * .4, y: at(b - 1).y * .6 + at(b - 2).y * .4 }; return { x: p.x * k, y: p.y * k }; };
  const sign = () => ({ x: 338, y: 256 }), BEYOND = 'M212 329C150 318 140 262 214 257L300 257'; // the road carries on along the beach
  const topOf = i => { if (i < 0) return H; let y = H; for (let b = 10 * i + 1; b <= Math.min(END, 10 * i + 10); b++) y = Math.min(y, ROAD[b].y); return y; }; // highest point a district reaches
  const edge = i => topOf(i - 1) - 40 / k; // fog of district i starts here
  let boxes = [], pinN = null, nodes = {}, ready = [];
  const hit = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const rect = (x, y, w, h) => ({ x: x - w / 2, y: y - h / 2, w, h });
  // Finds the quietest place for a label: off the road, off other nodes, inside what the camera shows at that height.
  function spot(list, w, h) {
    let best = null, bs = 1e9; for (const c of list) {
      const r = rect(c.x, c.y, w, h), L0 = clamp(lane(clamp(c.y, vh / 2, bottom - vh / 2)) - vw / 2, 0, W * k - vw) + 8, R0 = L0 + vw - 16; let v = c.cost || 0;
      v += (Math.max(0, L0 - r.x) + Math.max(0, r.x + w - R0)) * 40; for (const o of boxes) { v += hit(r, o) * (o.weight || 1); if (v > bs) break; } if (v < bs) { bs = v; best = c; }
    } boxes.push(rect(best.x, best.y, w + 4, h + 4)); return best;
  }
  const add = (c, x, y, inner, tap) => { const n = el('mnode ' + c, `<div class="mi0">${inner}</div>`); n.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; n._x = x; n._y = y; if (tap) press(n, { sfx: false, tap: () => { if (!stopped) tap(n); } }); spots.append(n); return n; };
  const face = (sprite, mad) => svg('mh_' + sprite + (mad ? '_mad' : ''));

  function build() {
    const B = s.block, D = distOf(B), nextBoss = Math.ceil(B / 5) * 5, seen = id => s.seen.includes(id); key = sig(); spots.replaceChildren(); nodes = { corner: {} }; boxes = [];
    // road: gold behind you, dark ahead
    const line = (a, b) => { let d = `${ROAD[a].x} ${ROAD[a].y}`; for (let i = a; i < b; i++) { const p = ROAD[Math.max(0, i - 1)], q = ROAD[i], r = ROAD[i + 1], t = ROAD[Math.min(END, i + 2)], f = v => v.toFixed(1); d += `C${f(q.x + (r.x - p.x) / 6)} ${f(q.y + (r.y - p.y) / 6)} ${f(r.x - (t.x - q.x) / 6)} ${f(r.y - (t.y - q.y) / 6)} ${r.x} ${r.y}`; } return d; }, cut = Math.min(B, END), upto = Math.min(END, (D + 1) * 10);
    let dots = ''; for (let b = 1; b <= upto; b++) if (b % 5) dots += `<circle cx="${ROAD[b].x}" cy="${ROAD[b].y}" r="${b === B ? 8 : 5.500}" fill="${b < B ? '#fff3d6' : b === B ? '#ff3d9a' : '#8d79b5'}"/>`;
    html(road, `<svg viewBox="0 0 ${W} ${H}" width="${W * k}" height="${H * k}" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="M${line(cut, END)}" stroke="#1d1030" stroke-opacity=".5" stroke-width="17"/><path d="M${line(0, cut)}" stroke="#1d1030" stroke-width="18"/><path d="M${line(0, cut)}" stroke="#ffc21a" stroke-width="10"/>${B > END ? `<path d="${BEYOND}" stroke="#1d1030" stroke-width="18"/><path d="${BEYOND}" stroke="#ffc21a" stroke-width="10" stroke-dasharray="14 15"/>` : ''}<g stroke="#1d1030" stroke-width="4">${dots}</g></svg>`);
    for (let b = 0; b <= upto; b++) boxes.push({ ...rect(ROAD[b].x * k, ROAD[b].y * k, 26, 26), weight: 1.5 });
    for (let b = 5; b <= END; b += 5) boxes.push({ ...rect(ROAD[b].x * k, ROAD[b].y * k - 4, 66, 70), weight: 4 });
    HIDEOUTS.forEach((h, i) => { if (i <= s.hideout + 1) boxes.push({ ...rect(HOME[h.id].x * k, HOME[h.id].y * k, 92, i === s.hideout + 1 ? 116 : 88), weight: 4 }); });
    const me0 = here(); boxes.push({ ...rect(me0.x, me0.y - 32, 54, 74), weight: 4 });
    // fog
    fogs.replaceChildren(); nodes.fog = {}; for (let i = D + 1; i <= 8; i++) fogs.append(nodes.fog[i] = fog(i));
    // homes
    HIDEOUTS.forEach((h, i) => { if (i > s.hideout + 1) return; const p = homeAt(h.id), cur = i === s.hideout, next = i > s.hideout; nodes[h.id] = add('mhome' + (p.x < W / 2 ? '' : ' mright') + (cur ? ' mcur' : next ? ' mnext' : ''), p.x * k, p.y * k, `${cur ? '<u class="mglo"></u>' : ''}<div class="mic">${svg('mapicon_' + h.id)}</div>${next ? `<b class="mtag">${money(h.cost)}</b>` : ''}`, () => homeCard(i)); });
    // corners and bosses
    for (let b = 5; b <= END; b += 5) {
      const p = at(b), i = game.bossInfo(b), c = i.big ? ' mbig' : '';
      if (b in s.corners) nodes.corner[b] = add('mboss mmine' + c, p.x * k, p.y * k, `<u class="mring"></u><div class="mfc">${face(i.sprite, true)}</div><em class="mflag">${svg('mh_flag')}</em><em class="mcoin">${svg('ic_cash')}</em>`, () => tapCorner(b));
      else if (b < B) add('mboss mpast' + c, p.x * k, p.y * k, `<div class="mfc">${face(i.sprite, true)}</div>`, () => bossCard(b));
      else if (b === nextBoss) nodes.now = add('mboss mnow' + c, p.x * k, p.y * k, `<div class="mfc">${face(i.sprite)}</div>`, () => bossCard(b));
      else if (i.big || distOf(b) === D) add('mboss mdark' + c, p.x * k, p.y * k, `<div class="mfc">${face(i.sprite)}</div><b>?</b>`, () => bossCard(b));
    }
    // the endless part
    if (B > END) { const p = sign(); nodes.sign = add('msign', p.x * k, p.y * k, `<u class="mring"></u><div class="msg"><small>${DISTRICT_LOOP}</small><b>BLOCK ${B}</b></div><em class="mcoin">${svg('ic_cash')}</em>`, () => signCard()); boxes.push({ ...rect(p.x * k, p.y * k, 130, 70), weight: 6 }); }
    // district names
    for (let i = 0; i <= Math.min(7, D); i++) { const w = (DISTRICTS[i].name.length * 10.500 + 26) * (vw <= 350 ? .82 : 1), c = []; for (let b = 10 * i + 1; b < 10 * i + 10; b++) for (const sx of [-1, 1]) for (const g of [18, 40, 66, 100]) for (const dy of [-26, 0, 26]) c.push({ x: ROAD[b].x * k + sx * (w / 2 + g), y: ROAD[b].y * k + dy, cost: b % 10 * 14 + g * 1.500 }); const p = spot(c, w, 30); const n = add('mname', p.x, p.y, `<b style="--dc:${COLORS[i]}">${DISTRICTS[i].name}</b>`); if (i === D) nodes.name = n; }
    // scenes you have seen, at the block where they happened (bosses and homes carry their own on their card)
    for (const x of STORY) { const b = sceneBlock(x); if (!b || !seen(x.id) || b > B) continue; const o = at(b), c = []; for (let a = 0; a < 16; a++) for (const r of [34, 44, 58, 76]) c.push({ x: o.x * k + Math.cos(a * .393) * r, y: o.y * k + Math.sin(a * .393) * r, cost: r }); const p = spot(c, 32, 32); add('mscene', p.x, p.y, svg('mh_play'), n => { sfx('click'); hap('light'); bump(n.firstChild, 1.3); playScene(x.id); }); }
    // you
    pinN = add('mpin', me0.x, me0.y, `<div class="mbob">${svg('map_pin')}</div>`); pinN.style.zIndex = 5;
    cities(); update(true);
  }
  const homeAt = id => { const p = HOME[id]; return { x: p.x + (p.x < W / 2 ? -12 : 12) * (id !== 'island'), y: p.y + 6 }; };
  const sceneBlock = x => x.id === 'intro' || x.need[0] !== 'block' || /^b\d$/.test(x.id) || (x.need[1] % 5 === 0 && x.id !== 'bot') ? 0 : Math.min(x.need[1], END);
  const cornerScene = b => b === 5 ? 'dave' : b % 10 === 0 ? 'b' + b / 10 : '';
  const playScene = id => { hideCard(); host.playStory?.(id); };

  function fog(i) {
    const y1 = edge(i) * k, y0 = i === 8 ? -140 : Math.max(0, edge(i + 1) * k), n = el('mfog'), cw = 250 * k, ch = cw * HOMES_ART.map_cloud.h / HOMES_ART.map_cloud.w, w = W * k, put = (x, y, z, f) => { const c = el('mcl', svg('map_cloud')); c.style.cssText = `left:${(x - cw * z / 2).toFixed(0)}px;top:${(y - ch * z / 2).toFixed(0)}px;width:${(cw * z).toFixed(0)}px;height:${(ch * z).toFixed(0)}px`; if (f) c.firstChild.style.transform = 'scaleX(-1)'; c._dx = x < w / 2 ? -1 : 1; n.append(c); };
    n.style.cssText = `top:${y0.toFixed(0)}px;height:${Math.max(0, y1 - y0).toFixed(0)}px`; n.append(el('mmist'));
    const hgt = y1 - y0; let q = i * 7919 + 13; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647; for (let y = ch * .5; y < hgt - ch * .8; y += ch * (.85 + rnd() * .3)) { const x = rnd(); put(w * (x * .5 - .02), y + ch * rnd() * .4, .7 + rnd() * .45, rnd() > .5); put(w * (x * .5 + .5 + rnd() * .1), y + ch * rnd() * .5, .65 + rnd() * .5, rnd() > .5); }
    for (let j = 0; j < 5; j++) put(w * (j + .5) / 5 + (j % 2 ? 10 : -10), hgt - (j % 2 ? ch * .22 : ch * .05), 1 + j % 2 * .15, j % 2); return n;
  }
  // The fog of a freshly opened district rolls away to both sides and its name stamps in.
  function rollBack(i) {
    const n = fog(i); fogs.prepend(n); const name = nodes.name; if (name) name.style.opacity = 0;
    return () => { sfx('whoosh'); hap('medium'); for (const [j, c] of [...n.children].entries()) if (j) anim(c, [{ transform: 'none', opacity: 1 }, { transform: `translateX(${-c._dx * 14}px)`, opacity: 1, offset: .15 }, { transform: `translateX(${c._dx * W * k * .7}px) scale(1.25)`, opacity: 0 }], 1100 + j % 4 * 110, { delay: j % 5 * 60, easing: 'cubic-bezier(.5,0,.7,.4)', fill: 'forwards' }); anim(n.firstChild, [{ opacity: 1 }, { opacity: 0 }], 1100, { easing: 'ease-in', fill: 'forwards' });
      setTimeout(() => { n.remove(); if (!name) return; name.style.opacity = ''; if (!on) return; sfx('unlock'); hap('success'); anim(name.firstChild, [{ transform: 'scale(2.6) rotate(-12deg)', opacity: 0 }, { transform: 'scale(.92)', opacity: 1, offset: .7 }, { transform: 'none' }], 360, { easing: 'ease-in' }); }, 1150); };
  }

  // Earlier cities: postcards under Ash Street.
  function cities() {
    const z = add('mdesk', 0, H * k, ''); z.style.width = W * k + 'px'; if (!s.cities.length) return; const n = s.cities.length, list = s.cities.map((b, i) => [i + 1, b]).slice(-3), w = Math.min(116, (vw - 40) / 3), cx = clamp(lane(bottom - vh / 2), vw / 2, W * k - vw / 2);
    list.forEach(([i, b], j) => { const x = cx + (j - (list.length - 1) / 2) * (w + 10); let h = 0; HIDEOUTS.forEach((o, m) => { if (b >= o.block) h = m; }); const c = add('mpost', x, H * k + 78, `<div class="mpc" style="width:${w}px;--dc:${COLORS[Math.min(7, distOf(b))]}">${svg('mapicon_' + HIDEOUTS[h].id)}<b>City ${i}</b><small>block ${b}</small></div>`, () => cityCard(i, b)); c.firstChild.style.rotate = [-4, 2, -2][j] + 'deg'; });
    if (n > 3) add('mrest', cx, H * k + 14, `<small>and ${n - 3} more before that</small>`);
  }

  // ---- the one card -------------------------------------------------------------------------------------
  let live = null; // refreshes the open card
  function openCard(pic, title, line, btns = [], refresh) {
    const was = card.hidden; card.replaceChildren(el('mpic', pic), el('mtx', `<b>${title}</b><span>${line}</span>`)); const t = q(card, '.mtx span'); for (const b of btns) card.append(b); live = refresh ? () => refresh(t, btns) : null; live?.(); sinceCard = 0; show(card, true); cls(foot, 'mopen', true);
    anim(card, was ? [{ transform: 'translateY(110%)' }, { transform: 'none' }] : [{ transform: 'scale(.97)' }, { transform: 'none' }], was ? 220 : 120, { easing: 'cubic-bezier(.2,1.2,.4,1)' });
  }
  function hideCard() { if (card.hidden) return false; live = null; card.hidden = true; card._v = false; cls(foot, 'mopen', false); return true; }
  let cy = null; card.addEventListener('pointerdown', e => { cy = e.clientY; }); card.addEventListener('pointermove', e => { if (cy != null && e.clientY - cy > 26) { cy = null; releaseAll(); hideCard(); } }); card.addEventListener('pointerup', () => { cy = null; });
  const replay = id => id && s.seen.includes(id) ? [button('mgo purple', svg('mh_play'), { tap: () => playScene(id) })] : [];
  const focus = n => goTo(n._x, clamp(n._y, cam.y + 110, cam.y + vh - 170) === n._y ? cam.y + vh / 2 : n._y, 320);
  function bossCard(b) {
    sfx('click'); hap('light'); const i = game.bossInfo(b), nxt = b === Math.ceil(s.block / 5) * 5;
    if (b < s.block) return openCard(face(i.sprite, true), i.name, 'You walked right past. He is still upset.');
    if (!nxt) return openCard(`<div class="msil">${face(i.sprite)}</div>`, 'Somebody', `Owns Block ${b}. Does not know your name yet.`);
    const ok = s.block === b, line = () => `<q>${i.taunt}</q><i>${ok ? s.rematch ? `Serve ${s.rematch} more, then go again` : `Sell ${fmt(i.need)} in ${i.time}s` : `Sell ${fmt(i.need)} in ${i.time}s. ${b - s.block} block${b - s.block > 1 ? 's' : ''} away`}</i>`;
    openCard(face(i.sprite), i.name, line(), ok ? [button('mgo red', '<span>FIGHT</span>', { sfx: false, tap: () => { if (game.has('boss') && !s.rematch && !s.cop) { close(); game.challenge(); } else sfx('nocash'); } })] : [], (t, [f]) => { html(t, line()); if (f) cls(f, 'moff', !!s.rematch); });
  }
  function homeCard(i) {
    sfx('click'); hap('light'); const h = HIDEOUTS[i], id = i ? h.id : 'intro', pic = svg('mapicon_' + h.id);
    if (i <= s.hideout) return openCard(pic, homeName(h), i === s.hideout ? `Home. ${h.blurb}` : WAS[i], replay(id));
    const b = h.block - 1, ok = s.block >= h.block, who = game.bossInfo(b).name;
    openCard(pic, homeName(h), '', ok ? [button('mgo green', '<span>GO</span>', { tap: () => { close(); ui.openTab?.('empire', 'home'); } })] : [], t => html(t, ok ? `${money(h.cost)} and the keys are yours.` : `${money(h.cost)}. ${who} holds the street at Block ${b}.`));
  }
  function signCard() { const late = game.corners().filter(c => c.block > END && c.fill >= .01); if (late.length) take(late, nodes.sign); bossCard(Math.ceil(s.block / 5) * 5); }
  function cityCard(i, b) {
    sfx('click'); hap('light'); const old = STORY.filter(x => s.seen.includes(x.id)), n = el('mmem'); // everything you remember, wherever the new road has got to
    openCard(`<div class="cityn">${i}</div>`, `City ${i}: block ${b}`, 'Nobody there says your name out loud.'); for (const x of old) n.append(button('mem', `${svg('mh_play')}<span>${x.title}</span>`, { tap: () => playScene(x.id) })); card.append(n);
  }

  // ---- collecting -----------------------------------------------------------------------------------------
  function coins(x, y, n) { // screen px
    const tx = 30, ty = (ui.layout?.insets?.top || 0) + 30; for (let i = 0; i < n; i++) { const c = el('', svg(i % 3 ? 'fx_coin' : 'fx_bill'), 'i'), a = i / n * 6.28 + 1, r = 26 + i % 3 * 12, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; fx.append(c); const m = v => `translate(${(v[0] - 13).toFixed(0)}px,${(v[1] - 13).toFixed(0)}px)`;
      anim(c, [{ transform: m([x, y]) + ' scale(.4)' }, { transform: m([px, py]) + ' scale(1.1)', offset: .32, easing: 'cubic-bezier(.6,0,.9,.6)' }, { transform: m([tx, ty]) + ' scale(.6)' }], 620 + i * 34, { easing: 'cubic-bezier(.2,.9,.4,1)', fill: 'both' }).finished.then(() => { c.remove(); if (i === 0 || i === n - 1) bump(cashB, 1.12); }, () => c.remove()); }
  }
  function take(list, n) { let sum = 0; for (const c of list) sum += game.collectCorner(c.block); if (!sum) return 0; burst(n, sum); refresh(); return sum; }
  function burst(n, sum, quiet) { const x = clamp(n._x - cam.x, 20, vw - 20), y = clamp(n._y - cam.y, 90, vh - 60); coins(x, y, quiet ? 4 : 8); const i = n.firstChild; bump(i, 1.25); if (Math.abs(n._y - cam.y - vh / 2) < vh / 2) floater(n, '+' + money(sum), 'cashf'); if (!quiet) { sfx('cash_big'); hap('success'); } }
  function tapCorner(b) {
    const n = nodes.corner[b], c = game.corners().find(x => x.block === b), i = game.bossInfo(b); if (!c || !n) return; const got = c.cash >= 1 || c.fill >= .01 ? take([c], n) : 0; if (!got) { sfx('click'); hap('light'); }
    const line = () => { const f = game.corners().find(x => x.block === b)?.fill || 0, m = Math.ceil((1 - f) * T.cornerCap / 60); return f >= 1 ? 'Till is full. Tap the face.' : `Your corner now. Till full in ${m >= 60 ? Math.floor(m / 60) + 'h ' : ''}${m % 60}m`; };
    openCard(face(i.sprite, true), i.name, line(), replay(cornerScene(b)), t => text(t, line()));
  }
  function collectAll() {
    const list = game.corners().filter(c => c.fill >= .01); if (!list.length) return; let sum = 0; const got = []; for (const c of list) { const v = game.collectCorner(c.block); if (v) { sum += v; got.push([c, v]); } } if (!sum) return;
    sfx('cash_big'); hap('success'); hideCard(); refresh(); const seen = got.map(([c, v]) => [c.block > END ? nodes.sign : nodes.corner[c.block], v]).filter(([n]) => n && n._y > cam.y - 30 && n._y < cam.y + vh + 30).slice(0, 8);
    if (!seen.length) coins(vw / 2, vh - 90, 12); seen.forEach(([n, v], i) => setTimeout(() => { if (on) { burst(n, v, true); sfx('pop'); } }, i * 90)); floater(foot, '+' + money(sum), 'mil');
  }

  // ---- keeping it fresh --------------------------------------------------------------------------------------
  const sig = () => [s.block, s.hideout, s.cities.length, s.seen.length, Object.keys(s.corners).length].join(); let beat = 0;
  function refresh() {
    const list = game.corners(); let sum = 0, over = 0, late = 0, lateN = 0; for (const c of list) { sum += c.cash; if (c.fill > .25) over++; const n = nodes.corner[c.block]; if (c.block > END) { late += c.fill; lateN++; } else if (n) ring(n, c.fill); } if (nodes.sign) ring(nodes.sign, lateN ? late / lateN : 0);
    show(all, over > 1 && card.hidden && !intro); text(all.lastChild, money(sum)); live?.();
  }
  const ring = (n, f) => { prop(n, '--f', Math.round(f * 60) * 6 + 'deg'); cls(n, 'mfull', f >= .9); };
  function update(force) {
    if (!on) return; const l = ui.layout; if (l && (l.w !== vw || l.h !== vh)) { size(); goMeNow(); return; }
    if (force !== true && !intro && !drag && key !== sig()) { const d0 = +key.split(',')[0], d1 = distOf(s.block), near = me.hidden && card.hidden; build(); if (near) goMe(); if (d1 > distOf(d0) && d1 < 9) rollBack(d1)(); remember(); }
    text(cashT, money(s.cash)); if (force !== true && beat++ % 5) return;
    const i = distOf(s.block), n = (s.block - 1) % 10 + 1; text(pN, i < 8 ? DISTRICTS[i].name : DISTRICT_LOOP); text(pV, i < 8 ? `${n}/10` : `${s.block}`); prop(pF, 'transform', `scaleX(${i < 8 ? n / 10 : 1})`); prop(prog, '--dc', COLORS[i % 8]); refresh();
  }
  function size() {
    const l = ui.layout; vw = l.w; vh = l.h; const w = clamp(vw * 1.38, 480, 780); k = w / W; top = (l.insets?.top || 0) + 62; bottom = H * k + (s.cities.length ? 212 : 62) + (l.insets?.bottom || 0); for (const n of [canvas, road, fogs]) { n.style.width = w + 'px'; n.style.height = H * k + 'px'; } world.style.width = w + 'px'; world.style.setProperty('--hs', Math.round(clamp(88 * k, 60, 92)) + 'px');
follow = lanes(); build();
  }
  const goMeNow = () => { const h = here(); goTo(h.x, h.y - 20, 0); };

  // ---- opening -------------------------------------------------------------------------------------------------
  const KEY = 'stoop_map'; let mem = { c: 0, b: 0, h: 0 }; try { mem = { ...mem, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* optional */ }
  const remember = () => { mem = { c: s.cities.length, b: s.block, h: s.hideout }; try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* optional */ } };
  let introDone = null;
  function endIntro() { if (!intro) return; intro = false; tween = null; introDone?.(); introDone = null; refresh(); }
  function open() {
    if (on) return; on = true; loadArt(); show(node, true); cls(node, 'on', true); size(); raster(); sfx('whoosh'); hap('light'); anim(node, [{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'none' }], 220, { easing: 'ease-out' });
    const fresh = mem.c !== s.cities.length || Math.floor((mem.b - 1) / 5) < Math.floor((s.block - 1) / 5) || mem.h < s.hideout, newD = mem.c !== s.cities.length ? 0 : mem.b ? distOf(mem.b) : 0, D = distOf(s.block), h = here(); remember();
    if (!fresh) { goMeNow(); return; }
    const roll = D > newD && D < 9 ? rollBack(D) : null; cam.off = 0; cam.y = limY(H * k - vh); intro = true; show(all, false); const passed = Object.values(nodes.corner).sort((a, b) => b._y - a._y); for (const n of passed) n.style.opacity = 0; let i = 0;
    introDone = () => { for (; i < passed.length; i++) passed[i].style.opacity = ''; roll?.(); };
    const far = Math.abs(limY(h.y - 20 - vh / 2) - cam.y); place(); setTimeout(() => { if (!on || !intro) return; goTo(h.x, h.y - 20, clamp(600 + far * .9, 800, 1800), () => endIntro()); tween.step = () => { while (i < passed.length && passed[i]._y > cam.y + vh * .5 - 30) { const n = passed[i++]; n.style.opacity = ''; anim(n.firstChild, [{ transform: 'scale(.2)' }, { transform: 'scale(1.25)', offset: .6 }, { transform: 'none' }], 260, { easing: 'ease-out' }); sfx('pop'); hap('tick'); } }; }, 260);
  }
  function close() {
    if (!on) return false; if (intro) { intro = false; introDone = null; } on = false; drag = tween = null; cam.v = 0; cancelAnimationFrame(raf); raf = 0; hideCard(); cls(node, 'on', false); sfx('tab'); anim(node, [{ opacity: 1 }, { opacity: 0, transform: 'scale(1.04)' }], 150, { easing: 'ease-in', fill: 'forwards' }); setTimeout(() => { if (!on) { show(node, false); fx.replaceChildren(); } for (const a of node.getAnimations?.() || []) a.cancel(); }, 150);
    clearTimeout(freeT); freeT = setTimeout(() => { if (!on) free(); }, 45000); return true; // hand the memory back if the map stays shut
  }
  const back = () => on && (hideCard() || close()); game.on('bossintro', close); game.on('cop', close);
  return { node, open, close, back, update, get on() { return on; }, dot: () => { const t = s.clock - T.cornerCap * .9; for (const b in s.corners) if (s.corners[b] <= t) return true; return false; }, debug: { cam, busy: () => intro || !!tween, spots: () => nodes, road: () => ROAD.map(p => ({ x: p.x * k, y: p.y * k })), goTo } };
}
