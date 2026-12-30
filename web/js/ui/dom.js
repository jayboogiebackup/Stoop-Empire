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
export function press(n, opts) { n._press = typeof opts === 'function' ? { tap: opts } : opts; n.dataset.b = ''; if (n.tagName !== 'BUTTON' && !n.hasAttribute('role')) n.setAttribute('role', 'button'); return n; }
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
// Swipe a floating thing away. dirs: any of 'l','r','u'. It follows the finger, then flies off (away(dir)) or springs back.
// Uses the `translate` property, so it never fights a transform animation on the same node.
export function swipe(n, dirs, away) {
  let d = null; n.style.touchAction = 'none';
  n.addEventListener('pointerdown', e => { if (!e.button) d = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, ax: '', v: 0 }; });
  window.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.ax) { if (Math.hypot(dx, dy) < 8) return; d.ax = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'; }
    const raw = d.ax === 'x' ? dx : dy, dir = d.ax === 'x' ? (dx < 0 ? 'l' : 'r') : dy < 0 ? 'u' : 'd', ok = dirs.includes(dir), v = ok ? raw : raw * .18; d.dir = ok ? dir : ''; d.v = v;
    n.style.translate = d.ax === 'x' ? `${v}px 0` : `0 ${v}px`; n.style.opacity = ok ? Math.max(.35, 1 - Math.abs(v) / 260) : '';
  });
  const end = e => {
    if (!d || e.pointerId !== d.id) return; const p = d; d = null; if (!p.ax) return; const fast = Math.abs(p.v) / Math.max(16, e.timeStamp - p.t) > .45, go = p.dir && e.type === 'pointerup' && (Math.abs(p.v) > 44 || (fast && Math.abs(p.v) > 14));
    const from = n.style.translate, far = p.dir === 'l' ? '-110% 0' : p.dir === 'r' ? '110% 0' : '0 -160%', reset = () => { n.style.translate = ''; n.style.opacity = ''; };
    if (!go) { reset(); anim(n, [{ translate: from }, { translate: '0 0' }], 220); return; }
    const a = anim(n, [{ translate: from, opacity: 1 }, { translate: far, opacity: 0 }], 140, { easing: 'ease-in', fill: 'forwards' }); a.finished.catch(() => {}).then(() => { away(p.dir); reset(); a.cancel(); });
  };
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end); return n;
}
// Small things the player told us (stowed icons, seen dots), kept outside the save.
export const memo = { get(k, d) { try { return JSON.parse(localStorage.getItem('stoop_' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('stoop_' + k, JSON.stringify(v)); } catch { /* optional */ } } };
// Two icons the sprite sheet does not have.
const wrap = x => `<svg class="spr" viewBox="0 0 100 100"><g stroke="#1d1030" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round">${x}</g></svg>`;
export const MAP_ICON = wrap('<path d="M8 24l28-10v64L8 88z" fill="#8fe06a"/><path d="M36 14l28 10v64L36 78z" fill="#fff3d6"/><path d="M64 24l28-10v64L64 88z" fill="#5fc9f0"/><path d="M18 66c10-14 18 4 30-10" fill="none" stroke="#ff8a2b" stroke-dasharray="8 8"/><path d="M68 62c-13-15-16-22-16-29a16 16 0 0 1 32 0c0 7-3 14-16 29z" fill="#ff4b6b"/><circle cx="68" cy="33" r="5.5" fill="#fff"/>');
export const PHONE_ICON = wrap('<rect x="26" y="6" width="50" height="88" rx="10" fill="#3a2a5c"/><rect x="34" y="18" width="34" height="58" rx="3" fill="#7fe8ff"/><path d="M39 28h24v14H50l-7 7v-7h-4z" fill="#fff"/><path d="M46 56h17v10H46z" fill="#5fd43a" stroke-width="4"/><path d="M46 85h10" fill="none" stroke="#fff"/>');
// Horizontal segmented control. items: [[value, label]], returns node with .set(v)
export function segments(items, onPick, c = '') {
  const n = el('seg ' + c), map = new Map();
  for (const [v, label] of items) { const x = press(el('sg', `<span>${label}</span><em class="dot" hidden></em>`), { tap: () => onPick(v) }); map.set(v, x); n.append(x); }
  n.set = v => { for (const [k, x] of map) cls(x, 'on', k === v); };
  n.item = v => map.get(v); n.dot = (v, on) => show(q(map.get(v), '.dot'), on);
  return n;
}
