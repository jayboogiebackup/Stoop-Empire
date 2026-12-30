// The phone: customers text you big orders. Send what you have, whenever. Nobody gets mad; they just leave you on read.
import { el, q, text, html, cls, show, fill, svg, button, press, swipe, bump, anim, floater, esc, memo } from './dom.js';
import { fmt, money, time } from '../engine.js';
import { PRODUCTS } from '../data.js';

const WHO = { k1: 'Drum Circle Greg', k2: 'Bev (cats)', k3: 'Moonbeam', k4: 'Linda, Accounts', k5: 'Bingo Barb', k6: 'Chug', k7: 'Miss Fontaine', k8: 'Raven (Kevin)', k9: 'Site Foreman', k10: 'Do Not Answer', k11: 'Tourist??', k12: 'Normal Man', vip: 'THE TALENT' };
const DONE = {
  k1: ['you saved the circle. the drum says thank you', 'bro i cried. good cry'], k2: ['The kittens will never know your name. But I will.', 'Mr. Whiskers bid on a boat'], k3: ['ur aura is so green rn', 'the retreat is over. nobody left'], k4: ['Received. Expensing it as "stationery".', 'per my last email: wow'],
  k5: ['BINGO!!!! I MEAN THANK YOU', 'STILL CANT TURN IT OFF'], k6: ['LEGEND. toga reserved for you', 'the togening has begun'], k7: ['Darling. A standing ovation.', 'Front row. Wear something loud.'], k8: ['i wrote you a poem. it is about rain', 'one person came. it was my mom'],
  k9: ['Break extended til Friday.', 'Crane is asleep. All good.'], k10: ['who is this', 'wrong number. thank you though'], k11: ['Is very good souvenir! I tell whole bus', 'The bus wants more'], k12: ['we are delighted. i am delighted', 'please disregard the paw prints'], vip: ['You were never here. Great work.', 'My people like your people']
};
const PART = ['sent {n}. rest is still growing lol', '{n} now, more later. be cool', 'heres {n}. plants dont do overtime'];

export function createPhone(ui, layer) {
  const { game, s, sfx, hap } = ui; let m = null, list = null, rows = new Map(); let read = memo.get('read', []);
  const unread = () => ui.open('phone') ? s.orders.filter(o => !read.includes(o.id)).length : 0;
  const markRead = () => { read = s.orders.map(o => o.id); memo.set('read', read); };
  const ready = o => Math.floor(Math.min(o.left, s.stock[o.p]));
  function thread(o) {
    const d = PRODUCTS[o.p], n = el('thr', `<div class="tav">${svg(o.k)}</div><div class="tb"><div class="tn"><b>${WHO[o.k] || 'Unknown'}</b><small></small></div><div class="bub in">${esc(o.text)}</div>
      <div class="ord"><div class="ot"><i>${svg('bag_' + d.id)}</i><span></span><b class="rw">${svg('ic_cash')}<u></u></b><b class="rw">${svg('ic_tooth')}${o.tooth}</b></div><div class="bar"><i></i></div></div></div>`);
    n._o = o; n._left = q(n, 'small'); n._cnt = q(n, '.ot span'); n._pay = q(n, '.ot u'); n._bar = q(n, '.bar i');
    n._go = button('send', '<span></span>', { sfx: false, tap: () => send(n) }); n._gt = q(n._go, 'span'); q(n, '.ord').append(n._go);
    swipe(n, 'lr', () => { if (n._done) { rows.delete(o.id); n.remove(); sync(); return; } game.dropOrder(o.id); sfx('whoosh'); rows.delete(o.id); n.remove(); sync(); }); n.style.touchAction = 'pan-y'; return n;
  }
  const bubble = (n, c, t) => { const b = el('bub ' + c, esc(t)); q(n, '.tb').append(b); anim(b, [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], 220); b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return b; };
  function send(n) {
    const o = n._o, r = game.deliver(o.id); if (!r) { sfx('nocash'); hap('fail'); anim(n._go, [{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 180); return; }
    ui.used('phone');
    if (!r.done) { sfx('sell'); hap('light'); n._part?.remove(); n._part = bubble(n, 'out', PART[Math.floor(Math.random() * PART.length)].replace('{n}', fmt(r.units))); update(); return; }
    n._done = true; cls(n, 'done', true); n._part?.remove(); q(n, '.ord').remove(); text(n._left, ''); bubble(n, 'out', 'all of it. check the bush'); sfx('cash_big'); hap('success'); floater(n, `+${money(r.cash)}`, 'cashf');
    const dots = setTimeout(() => { const t = bubble(n, 'in typing', '…'), a = DONE[o.k] || DONE.k10; setTimeout(() => { t.remove(); if (!m) return; bubble(n, 'in', a[Math.floor(Math.random() * a.length)]); sfx('pop'); }, 900); }, 500); void dots; update();
  }
  function sync() { // rows follow s.orders; finished threads stay until the phone closes
    if (!m) return; for (const o of s.orders) if (!rows.has(o.id)) { const n = thread(o); rows.set(o.id, n); list.append(n); }
    for (const [id, n] of rows) if (!n._done && !s.orders.some(o => o.id === id)) { rows.delete(id); n.remove(); }
    show(m.empty, !rows.size); markRead();
  }
  function update() {
    if (!m) return; sync(); for (const n of rows.values()) { if (n._done) continue; const o = n._o = s.orders.find(x => x.id === n._o.id) || n._o, k = ready(o);
      text(n._left, time(Math.max(0, o.until - s.clock)) + ' left'); text(n._cnt, `${fmt(Math.floor(o.units - o.left))}/${fmt(o.units)}`); text(n._pay, money(game.orderPay(o))); fill(n._bar, 1 - o.left / o.units); cls(n._go, 'green', k > 0); cls(n._go, 'dark', !(k > 0)); text(n._gt, k > 0 ? (k >= Math.ceil(o.left) ? 'DELIVER' : `SEND ${fmt(k)}`) : 'SOLD OUT'); }
  }
  function open() {
    if (m || ui.modalOpen() || s.boss || s.cop || ui.busy()) return; sfx('pop'); rows = new Map(); list = el('thrs');
    const c = el('phone', `<div class="pbar"><span>4:20</span><i></i><span>3%</span></div><div class="phd"><b>Messages</b></div>`), empty = el('nomsg', `<div>${svg('pablo')}</div><b>No new messages</b><span>Just a pigeon looking at you.</span>`), x = press(el('pback', '<i></i>'), { tap: () => m?.close() }); x.setAttribute('aria-label', 'Close phone');
    c.append(list, x); list.append(empty); m = ui.modal(c, { closable: true, pause: false, cls: 'phonem', slide: true, onClose: () => { m = null; } }); m.empty = empty; empty._v = undefined; m.frame = null; update();
    let y = null; const hd = [q(c, '.phd'), q(c, '.pbar'), x]; for (const h of hd) { h.style.touchAction = 'none'; h.addEventListener('pointerdown', e => { y = e.clientY; }); h.addEventListener('pointermove', e => { if (y !== null) c.style.translate = `0 ${Math.max(0, e.clientY - y)}px`; }); const up = e => { if (y === null) return; const d = e.clientY - y; y = null; if (d > 70) m?.close(); else c.style.translate = ''; }; h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up); }
  }
  game.on('order', ({ order: o }) => { if (m) { sync(); return; } sfx('pop', { pitch: 7 }); hap('light'); ui.ping?.(); ui.toast({ icon: o.k, title: WHO[o.k] || 'New text', text: o.text, kind: 'text', go: open }); });
  for (const ev of ['bossintro', 'cop']) game.on(ev, () => m?.close(true));
  return { open, update, unread, get on() { return !!m; } };
}
