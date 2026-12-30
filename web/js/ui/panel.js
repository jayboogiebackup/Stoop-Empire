// The sliding shop panel. Three rests: 'down' (grow room showing), 'mid', 'up'. It follows the finger with transforms only.
import { el, cls, svg, press, releaseAll } from './dom.js';
import { computeLayout } from '../layout.js';

export function createPanel(ui, root) {
  const { host, sfx, hap } = ui, node = el('panel'), heads = el('heads'), bodies = el('bodies'), grip = press(el('grip', '<div></div>'), { sfx: false, tap: () => go(mode === 'up' ? 'mid' : 'up') });
  const peek = press(el('peek', `<span>${svg('ic_up')}UPGRADES</span>`), { sfx: false, tap: () => go('mid') });
  node.append(heads, bodies, grip, peek); let canRoom = false, canMove = false; // what the finger may reach right now
  let L = null, upH = 0, mode = 'mid', H = 0, seen = 0, drag = null, run = null, inner = false;
  const rest = m => m === 'down' ? L.peekH : m === 'up' ? upH : L.basePanelH;
  const setH = h => { if (H !== h) { H = h; root.style.setProperty('--panelH', h + 'px'); } };
  // Show `v` px of the panel. The element is only ever resized when it needs to be taller than it is.
  const place = v => { if (v > H + 17) setH(v > L.basePanelH + 17 ? upH : L.basePanelH); seen = v; node.style.transform = v === H ? '' : `translateY(${H - v}px)`; };
  const tell = m => { if (host.panel === m || (host.panel === undefined && L.panel === m)) return; inner = true; host.setPanel(m); inner = false; };
  const paint = () => { cls(root, 'exp', mode === 'up'); cls(root, 'down', mode === 'down'); };
  function settle() { run = null; node.style.willChange = ''; setH(mode === 'up' ? upH : L.basePanelH); place(rest(mode)); tell(mode); }
  function go(m, quiet, vel = 0) {
    if (!canMove) m = 'mid'; else if (m === 'down' && !canRoom) m = 'mid';
    if (!L || (m === mode && !drag && !run && seen === rest(m))) return; const from = now(); stop(); drag = null;
    if (!quiet && m !== mode) { sfx('whoosh'); hap('tick'); } mode = m; paint(); if (m === 'down' || m === 'up') tell(m); // the room has to be drawn before it is uncovered
    place(Math.max(from, rest(m))); const h = H, to = rest(m); seen = to; node.style.transform = `translateY(${h - to}px)`;
    const d = Math.abs(from - to); if (d < 1 || !node.animate) { settle(); ui.moved?.(m); return; }
    run = node.animate([{ transform: `translateY(${h - from}px)` }, { transform: `translateY(${h - to}px)` }], { duration: vel > 500 ? Math.max(130, Math.min(280, d / vel * 2200)) : Math.min(300, 150 + d * .4), easing: 'cubic-bezier(.2,.9,.3,1)' }); run.from = from; run.onfinish = settle; ui.moved?.(m);
  }
  const now = () => { if (!run) return seen; const y = new DOMMatrixReadOnly(getComputedStyle(node).transform).m42; return H - y; };
  const stop = () => { if (run) { run.onfinish = null; run.cancel(); run = null; } };

  // --- dragging
  const START = 9;
  function begin(y, t) { const v = now(); stop(); releaseAll(); place(Math.max(0, v)); node.style.willChange = 'transform'; drag = { y, v, from: mode, pts: [[t, y]] }; }
  function move(y, t) {
    const d = drag; const hi = canMove ? upH : L.basePanelH, lo = canRoom && canMove ? L.peekH : L.basePanelH; let v = d.v - (y - d.y); if (v > hi) v = hi + Math.min(16, (v - hi) * .16); else if (v < lo) v = lo - Math.min(16, (lo - v) * .16); // soft stops
    if (canRoom && v < L.basePanelH - 2) tell('down'); d.pts.push([t, y]); if (d.pts.length > 6) d.pts.shift(); place(v);
  }
  function finish(t) {
    const d = drag, a = d.pts[0], b = d.pts[d.pts.length - 1], vel = t - b[0] < 90 && b[0] > a[0] ? -(b[1] - a[1]) / (b[0] - a[0]) * 1000 : 0; drag = null; // px/s, up is positive
    const M = !canMove ? ['mid'] : canRoom ? ['down', 'mid', 'up'] : ['mid', 'up']; let m = M.reduce((q, k) => Math.abs(rest(k) - seen) < Math.abs(rest(q) - seen) ? k : q);
    const went = seen - d.v; // a deliberate pull counts at any speed, unless it was reversed at the end
    if (Math.abs(vel) < 380 && m === d.from && Math.abs(went) > 44) m = M[Math.max(0, Math.min(M.length - 1, M.indexOf(m) + Math.sign(went)))];
    else if (vel > 380) m = M.find(k => rest(k) >= seen - 1) || 'up'; else if (vel < -380) m = [...M].reverse().find(k => rest(k) <= seen + 1) || 'down'; // a flick goes to the next stop
    if (m !== mode) { sfx('whoosh'); hap('tick'); mode = m; } paint();
    if (Math.abs(seen - rest(m)) < 1) { settle(); ui.moved?.(m); } else go(m, true, Math.abs(vel));
  }
  // Handle, header and the peek bar: plain pointer events (they are touch-action: none).
  let hold = null; const down = e => { if (e.button || drag) return; hold = { id: e.pointerId, y: e.clientY, x: e.clientX, t: e.timeStamp }; };
  for (const n of [grip, heads, peek]) n.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', e => { if (!hold || e.pointerId !== hold.id) return; const dy = e.clientY - hold.y; if (!drag) { if (Math.abs(dy) < START || Math.abs(dy) < Math.abs(e.clientX - hold.x)) return; begin(hold.y, hold.t); hold.on = true; } if (hold.on) move(e.clientY, e.timeStamp); });
  const up = e => { if (!hold || e.pointerId !== hold.id) return; const on = hold.on; hold = null; if (on && drag) finish(e.timeStamp); };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  // The list itself: only a pull down that starts with the list at its top is ours; everything else is native scrolling.
  let pull = null;
  bodies.addEventListener('touchstart', e => { pull = null; if (e.touches.length > 1 || drag) return; const l = e.target.closest('.list'), t = e.touches[0]; if (l && l.scrollTop <= 0) pull = { id: t.identifier, x: t.clientX, y: t.clientY, t: e.timeStamp, buy: !!e.target.closest('[data-b]')?._press?.hold }; }, { passive: true });
  bodies.addEventListener('touchmove', e => {
    if (!pull) return; const t = [...e.changedTouches].find(x => x.identifier === pull.id); if (!t) return; const dy = t.clientY - pull.y;
    if (!pull.on) { if (Math.abs(dy) < 3 && Math.abs(t.clientX - pull.x) < 3) return; if (dy <= 0 || dy < Math.abs(t.clientX - pull.x) * 1.2 || !e.cancelable || (pull.buy && e.timeStamp - pull.t > 350)) { pull = null; return; } pull.on = true; begin(pull.y, pull.t); }
    e.preventDefault(); move(t.clientY, e.timeStamp);
  }, { passive: false });
  const let_ = e => { const p = pull; if (!p || ![...e.changedTouches].some(x => x.identifier === p.id)) return; pull = null; if (p.on && drag) finish(e.timeStamp); };
  bodies.addEventListener('touchend', let_); bodies.addEventListener('touchcancel', let_);

  function resize(l) {
    const was = L; L = l; if (inner) return; upH = computeLayout(l.w, l.h, l.insets, 'up').panelH;
    if (!was || was.w !== l.w || was.h !== l.h || was.basePanelH !== l.basePanelH || !H) { stop(); drag = hold = pull = null; mode = l.panel || 'mid'; paint(); setH(mode === 'up' ? upH : l.basePanelH); place(rest(mode)); }
    else if (l.panel !== mode && !drag && !run) go(l.panel, true);
  }
  return { node, heads, bodies, grip, peek, allow(move, room) { canMove = move; canRoom = room; }, go, resize, get mode() { return mode; }, get busy() { return !!(drag || run); } };
}
