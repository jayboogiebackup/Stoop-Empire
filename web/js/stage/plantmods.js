// Upgrades you can see: what a plant has been given, where it stands, how it moves, and the pop when it turns up.
// A plant never wears everything at once: better things replace the first cheap ones. Nothing is stored: everything follows from the pot's level, helper, grower and one-off upgrades, so old saves get their props too.
// Positions are in plant units from the middle of the pot's foot: x right, y up. The pot is 120 x 70, a ripe plant about 190 tall.
import { register, has } from '../sprites.js';
import { PLANTMODS } from '../art/plantmods.js';
import { LAMP } from '../data.js';
import { Spring, clamp } from './gfx.js';
register(Object.fromEntries(Object.entries(PLANTMODS).filter(([id]) => !has(id)))); // a painted picture that is already there stays

// at: 'front' on the pot | 'rim' over the pot, under the plant | 'back' behind the plant | 'side' on the plank, towards the middle of the screen
// ax, ay: anchor inside the sprite. out: stands on the outer side and is mirrored to face the plant (draw it facing right). bar: hotbar only (the grow room has its own lamps and no floor space).
export const MODS = [ // drawn in this order
  { id: 'mod_ring',   when: p => p.lv >= 100,        at: 'back',  x: 0,   y: 112, ax: .5,  ay: .5, say: 'VIP PLANT!' },
  { id: 'mod_lamp',   when: p => p.lv >= LAMP.lv,    at: 'back',  x: 0,   top: true, ax: .5, ay: 0, bar: true, say: 'GROW LAMP!' },
  { id: 'mod_cooler', when: (p, up) => p.lv >= LAMP.lv && up('k1'), at: 'back', x: -38, top: true, dy: 12, ax: .5, ay: 0, bar: true, say: 'ICE PACK!' },
  { id: 'mod_over',   when: (p, up) => p.lv >= LAMP.lv && up('k2'), at: 'back', x: 38,  top: true, dy: 8,  ax: .5, ay: 0, bar: true, say: 'OVERCLOCKED!' },
  { id: 'mod_drip',   when: p => p.rig >= 1 && !p.auto, at: 'back',  x: 60,  y: 0,   ax: .11, ay: 1, out: true, say: 'DRIP DRIP!' },
  { id: 'mod_hand',   when: p => p.auto,             at: 'back',  x: 55,  y: 0,   ax: .31, ay: 1, out: true, say: 'HIRED!' },
  { id: 'mod_feed',   when: (p, up) => up(20),       at: 'back',  x: -33, y: 44,  ax: .5,  ay: 1, out: true, say: 'SUPER FEED!' },
  { id: 'mod_flag',   when: p => p.lv >= 35,         at: 'back',  x: 24,  y: 46,  ax: .18, ay: 1, say: 'TOP SHELF!' },
  { id: 'mod_soil',   when: p => p.lv >= 6,          at: 'rim',   x: 0,   y: 52,  ax: .5,  ay: 1, say: 'FRESH DIRT!' },
  { id: 'mod_tape',   when: p => p.lv >= 3 && p.lv < 25, at: 'front', x: -27, y: 14,  ax: .5,  ay: .5, say: 'PATCHED UP!' },
  { id: 'mod_thermo', when: p => p.lv >= 10 && p.lv < 50, at: 'front', x: 34,  y: 32,  ax: .5,  ay: .5, say: 'THERMOMETER!' },
  { id: 'mod_chain',  when: p => p.lv >= 50,         at: 'front', x: 0,   y: 38,  ax: .5,  ay: .5, say: 'GOLD CHAIN!' },
  { id: 'mod_badge',  when: (p, up) => p.lv >= 25 && !up(60), at: 'front', x: 0,   y: 24,  ax: .5,  ay: .5, say: 'GOLD STAR!' },
  { id: 'mod_gem',    when: (p, up) => up(60),       at: 'front', x: 0,   y: 24,  ax: .5,  ay: .5, say: 'DIAMOND!' },
  { id: 'mod_fan',    when: p => p.lv >= 15,         at: 'side',  x: 92,  y: 0,   ax: .5,  ay: 1, bar: true, say: 'A FAN!' },
  { id: 'mod_timer',  when: p => p.rig >= 2 && !p.auto, at: 'side', x: 142, y: 0, ax: .5,  ay: 1, bar: true, say: 'DING!' }
];
const IX = Object.fromEntries(MODS.map((m, k) => [m.id, k]));

export function createPlantMods({ G, E, game }) {
  const { s } = game, ctx = G.ctx, N = 8, on = Array.from({ length: N }, () => new Uint8Array(MODS.length)), pop = Array.from({ length: N }, () => MODS.map(() => new Spring(260, 11))), pick = Array.from({ length: N }, () => new Spring(120, 7));
  const M = { lamps: null }; // lamps: stage/lamp.js, asked how a lamp looks right now
  // Work out what every plant has now. Returns the newest thing on plant `i` when something turned up there.
  M.refresh = (i = -1) => {
    let fresh = null; for (let n = 0; n < N; n++) { const p = s.pots[n], up = need => s.ups.includes(typeof need === 'string' ? 'u_' + need : `u_p${n + 1}_${need}`); MODS.forEach((m, k) => { const v = p.lv > 0 && m.when(p, up) ? 1 : 0; if (v && !on[n][k] && n === i) { pop[n][k].x = -1; fresh = { ...m, k }; } on[n][k] = v; }); } return fresh;
  };
  M.has = (i, id) => !!on[i][IX[id]];
  M.warm = (i, d) => { if (M.has(i, 'mod_lamp') && game.has('crank')) { G.spr('mod_lampx', d); G.spr('mod_pull', d); } MODS.forEach((m, k) => { if (on[i][k]) G.spr(m.id, d); }); if (M.has(i, 'mod_fan')) G.spr('mod_blades', d); };
  M.step = dt => { for (let i = 0; i < N; i++) { if (!s.pots[i].lv) continue; pick[i].step(dt); for (let k = 0; k < MODS.length; k++) if (on[i][k]) pop[i][k].step(dt); } };
  M.outer = (dir, solo) => solo ? dir : -dir;
  M.picked = i => pick[i].kick(9);
  // A better pot is a wider pot.
  M.girth = i => { const lv = s.pots[i].lv; return 1 + .05 * ((lv >= 10) + (lv >= 25) + (lv >= 50)); };
  // P: a spot from the garden. dir: +1/-1 = side with free plank, room: how much of it, in plant units. solo: one plant alone, everything stands on its left.
  M.draw = (at, i, P, bar, dir, room, growing, solo) => {
    const d = P.d, T = E.T, out = M.outer(dir, solo), push = solo && (on[i][IX.mod_drip] || on[i][IX.mod_hand]) ? 44 : 0; if (!d) return;
    for (let k = 0; k < MODS.length; k++) {
      const m = MODS[k]; if (!on[i][k] || m.at !== at || m.bar && !bar) continue; const lamp = m.id === 'mod_lamp' ? M.lamps?.look(i) : null, e = G.spr(lamp?.id || m.id, d); if (!e?.bmp) continue; if (at === 'side' && m.x + push + e.w / 2 > room) continue;
      const q = 1 + pop[i][k].x, z = clamp(q, .02, 1.5), x = P.x + (at === 'side' ? dir * (m.x + push) : m.out ? out * m.x : m.x) * d * (at === 'front' ? M.girth(i) : 1), y = m.top ? P.top + 1 + (m.dy || 0) * d : P.y - m.y * d, flip = m.out && out > 0 ? -1 : 1; let rot = 0;
      if (m.id === 'mod_hand') rot = flip * (Math.sin(T * 1.6 + i) * .03 - pick[i].x * .5); else if (m.id === 'mod_timer') rot = Math.sin(T * 26) * .035 * (growing ? 1 : 0); else if (m.id === 'mod_chain' || m.id === 'mod_badge') rot = Math.sin(T * 2 + i) * .03; else if (m.id === 'mod_ring') rot = T * .25;
      if (m.id === 'mod_flag') rot = .1 + Math.sin(T * 2.4 + i) * .07;
      if (lamp) { rot = lamp.rot; const c = G.spr('mod_pull', d); if (c?.bmp) G.put(c, x + 20 * d, y + 46 * d, .5, .06, d, d, lamp.cord + Math.sin(T * 1.9 + i) * .06, 1); }
      if (m.id === 'mod_lamp' && lamp?.glow !== false) { G.add(true); G.put(G.glow('#ffe98a'), P.x, y + 70 * d, .5, .5, 1.25 * d, 1.5 * d, 0, .34 * z); G.add(false); }
      G.put(e, x, y, m.ax, m.ay, d * z * flip, d * z, rot, 1);
      if (m.id === 'mod_fan') { const b = G.spr('mod_blades', d); if (b?.bmp) G.put(b, x, y - 42.3 * d * z, .5, .5, d * z * .86, d * z * .86, T * 11, 1); G.put(e.glass ||= glass(e), x, y - 42.3 * d * z, .5, .5, d * z, d * z, 0, 1); }
      if (m.id === 'mod_timer') { G.world(); ctx.strokeStyle = '#ff4545'; ctx.lineCap = 'round'; ctx.lineWidth = 3 * d; const a = T * 1.2, cy = y - 23.7 * d; ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x + Math.sin(a) * 7 * d, cy - Math.cos(a) * 7 * d); ctx.stroke(); }
      if (m.id === 'mod_drip') { const u = T * .8 % 1, tx = P.x + out * (m.x - 48) * d; if (u < .55) { const r = 3.4 * d * Math.min(1, u * 6); G.world(); ctx.fillStyle = '#7fd8ff'; ctx.beginPath(); ctx.ellipse(tx, y - (72 - 24 * u * u * 3) * d, r * .8, r * 1.2, 0, 0, 7); ctx.fill(); } }
    }
  };
  const glass = () => G.tex('modglass', 50, 50, k => { k.strokeStyle = '#5fe0e8aa'; k.lineWidth = 1.6; for (let a = 0; a < 4; a++) { k.beginPath(); k.moveTo(25 + Math.cos(a * .785) * 20, 25 + Math.sin(a * .785) * 20); k.lineTo(25 - Math.cos(a * .785) * 20, 25 - Math.sin(a * .785) * 20); k.stroke(); } });
  M.refresh();
  return M;
}
