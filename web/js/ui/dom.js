// Small DOM toolkit: cached setters (so 10Hz updates never touch unchanged nodes) and one global press handler
// that keeps a reference to the pressed control, so a tap survives anything that happens to the node mid-press.
import { svg, dataUri, has } from '../sprites.js';
export { svg, dataUri, has };

export const el = (cls = '', html = '', tag = 'div') => { const n = document.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; };
export const q = (n, sel) => n.querySelector(sel);
export const text = (n, v) => { if (n._t !== v) { n._t = v; n.textContent = v; } };
export const html = (n, v) => { if (n._h !== v) { n._h = v; n.innerHTML = v; } };
export const cls = (n, c, on) => { on = !!on; const m = n._c ||= {}; if (m[c] !== on) { m[c] = on; n.classList.toggle(c, on); } };
export const show = (n, on) => { on = !!on; if (n._v !== on) { n._v = on; n.hidden = !on; } };
export const prop = (n, k, v) => { const m = n._p ||= {}; if (m[k] !== v) { m[k] = v; n.style.setProperty(k, v); } };
// Bars slide a full-width fill inside a clipped track (transform only, round ends never distort).
export const fill = (n, v) => { v = Math.round(Math.max(0, Math.min(1, v || 0)) * 500) / 5; if (n._f !== v) { n._f = v; n.style.transform = `translateX(${v - 100}%)`; } };
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const bar = (c = '') => `<div class="bar ${c}"><i></i></div>`;

// ---- pressing ------------------------------------------------------------------------------------
const presses = new Map();
let hooks = { click() {}, tick() {} };
export const setPressHooks = h => { hooks = h; };
export const pressing = () => presses.size > 0;
// opts: tap(e), hold() -> false to stop repeating, down(e), up(e), sfx: false to stay silent
export function press(n, opts) { n._press = typeof opts === 'function' ? { tap: opts } : opts; n.dataset.b = ''; return n; }
export function button(c, inner, opts) { const n = el('b ' + c, inner, 'button'); n.type = 'button'; return press(n, opts); }

function end(p) { presses.delete(p.id); clearTimeout(p.timer); p.el.classList.remove('down'); }
export const releaseAll = () => { for (const p of [...presses.values()]) { end(p); p.el._press.up?.({}); } }; // a drag took over
export function installPress(root) {
  root.addEventListener('pointerdown', e => {
    if (e.button) return; const n = e.target.closest('[data-b]'); if (!n || !n._press || n.disabled) return;
    const o = n._press, p = { id: e.pointerId, el: n, x: e.clientX, y: e.clientY, fired: 0 };
    const old = presses.get(e.pointerId); if (old) end(old);
    presses.set(e.pointerId, p); n.classList.add('down'); o.down?.(e);
    if (o.hold) { let wait = 150; const run = () => { if (!presses.has(p.id)) return; p.fired++; if (o.hold() === false) return; wait = Math.max(34, wait * .88); p.timer = setTimeout(run, wait); }; p.timer = setTimeout(run, 380); }
  });
  window.addEventListener('pointermove', e => { const p = presses.get(e.pointerId); if (p && !p.el._press.sticky && Math.hypot(e.clientX - p.x, e.clientY - p.y) > (p.el._press.slop || 14)) end(p); });
  window.addEventListener('pointerup', e => { const p = presses.get(e.pointerId); if (!p) return; end(p); const o = p.el._press; o.up?.(e); if (!p.fired && o.tap) { if (o.sfx !== false) hooks.click(); o.tap(e, p.el); } });
  window.addEventListener('pointercancel', e => { const p = presses.get(e.pointerId); if (p) { end(p); p.el._press.up?.(e); } });
  window.addEventListener('blur', releaseAll);
}

// ---- motion --------------------------------------------------------------------------------------
export const anim = (n, frames, ms, o = {}) => n.animate ? n.animate(frames, { duration: ms, easing: 'cubic-bezier(.3,1.5,.5,1)', ...o }) : { finished: Promise.resolve(), cancel() {} };
export const bump = (n, k = 1.14) => anim(n, [{ transform: `scale(${k})` }, { transform: 'scale(1)' }], 260);
export const shake = n => anim(n, [0, -7, 7, -5, 5, -2, 0].map(x => ({ transform: `translateX(${x}px)` })), 300, { easing: 'linear' });
export function floater(host, msg, c = '') {
  const live = host.querySelectorAll(':scope > .floater'); if (live.length > 5) live[0].remove();
  const n = el('floater ' + c, msg); n.style.setProperty('--dx', (Math.random() * 40 - 20).toFixed(0) + 'px'); host.append(n); setTimeout(() => n.remove(), 850); return n;
}
export const RAYS = '<div class="rays"></div>';
export function confetti(host, n = 26) {
  const c = ['#ffc21a', '#ff3d9a', '#5fd43a', '#35d6ff', '#fff3d6', '#c05bff'], box = el('confetti');
  for (let i = 0; i < n; i++) { const x = el('', '', 'i'), a = Math.random() * 6.28, d = 90 + Math.random() * 150; x.style.cssText = `background:${c[i % 6]};--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d - 60).toFixed(0)}px;--r:${(Math.random() * 900 - 450).toFixed(0)}deg;animation-delay:${(Math.random() * .1).toFixed(2)}s`; box.append(x); }
  host.append(box); setTimeout(() => box.remove(), 1500);
}
// Horizontal segmented control. items: [[value, label]], returns node with .set(v)
export function segments(items, onPick, c = '') {
  const n = el('seg ' + c), map = new Map();
  for (const [v, label] of items) { const x = press(el('sg', `<span>${label}</span><em class="dot" hidden></em>`), { tap: () => onPick(v) }); map.set(v, x); n.append(x); }
  n.set = v => { for (const [k, x] of map) cls(x, 'on', k === v); };
  n.item = v => map.get(v); n.dot = (v, on) => show(q(map.get(v), '.dot'), on);
  return n;
}
