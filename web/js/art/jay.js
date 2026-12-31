// Jay is built from layers that all share one 200x260 space, so any body, face and outfit fit together:
//   body (jb_* or a whole outfit jf_*) < shoes < chain < thing in his hand < head (jh_*) < face item < hat < raised hands
// dress(pose, equip) returns the id of the finished sprite; every canvas, menu and story scene goes through it.
import { register, has } from '../sprites.js';
import { RASTER } from './raster.js';

// pose -> [body, face]. Bodies: idle (hand on hip), offer (open palm to the right), cheer (arms up), down (arms hang).
const POSES = { idle: ['idle', 'idle'], blink: ['idle', 'blink'], sell: ['offer', 'sell'], cheer: ['cheer', 'cheer'], shock: ['cheer', 'shock'], sad: ['down', 'sad'] };
// A thing standing on his open palm (PALM = its bottom centre). [sprite, scale, sink]
export const PALM = [166, 135];
const HELD = { bag: ['bag_p1', .5, 3], can: ['pot_p1', .42, 4], sprout: [['p1_2', .5, -20], ['pot_p1', .42, 4]], key: ['held_key', .8, 2], plug: ['held_plug', .8, 2], note: ['held_note', .8, 2], cash: ['held_cash', .8, 2], none: [] };
const SIZE = { bag_p1: [100, 97], pot_p1: [120, 66], p1_2: [120, 136] }, onPalm = ([id, k, sink]) => { const [w, foot] = SIZE[id] || [60, 78]; return [id, PALM[0] - w * k / 2, PALM[1] + sink - foot * k, k]; };
const held = t => { const h = HELD[t]; return !h?.length ? [] : (Array.isArray(h[0]) ? h : [h]).map(onPalm); };

const made = new Set();
// eq: { head, face, neck, fit, feet } item ids. Without a hat he wears his own cap; bare = no hat at all.
export function layers(body, face, eq = {}, { bare = false, thing = '' } = {}) {
  const fit = eq.fit && `jf_${eq.fit}_${body}`, base = fit && RASTER[fit] ? fit : 'jb_' + body, grill = eq.face === 'grill' && { idle: 'gear_grill', blink: 'gear_grill', sell: 'gear_grill_cheer', cheer: 'gear_grill_cheer' }[face];
  const old = SHOW_OLD_FITS && fit && base !== fit && [{ offer: `gear_${eq.fit}_sell`, down: `gear_${eq.fit}_down` }[body] || '', 'gear_' + eq.fit].find(has); // outfit not repainted yet: its old picture brings its own arms, so only legs and collar of the new body are used (arms stay down when he cheers: the old raised arms have gaps)
  const list = [old ? 'jb_legs' : base, old, eq.feet && 'gear_' + eq.feet, eq.neck && 'gear_' + eq.neck, ...held(thing), 'jh_' + face, eq.face === 'grill' ? grill : eq.face && 'gear_' + eq.face, bare ? '' : eq.head ? 'gear_' + eq.head : 'gear_own', !old && base + '_hands'];
  return list.filter(l => l && has(Array.isArray(l) ? l[0] : l));
}
const SHOW_OLD_FITS = false; // tux, apron and gold suit show the plain hoodie until they are repainted: the old art clips on the new body
export function figure(body, face, eq, o = {}) {
  const id = `jay:${body}:${face}:${o.thing || ''}:${o.bare ? 'bare' : ''}:` + ['head', 'face', 'neck', 'fit', 'feet'].map(k => eq?.[k] || '').join('|');
  if (!made.has(id)) { made.add(id); const e = { ...eq }; register({ [id]: { w: 200, h: 260, get layers() { return layers(body, face, e, o); } } }); /* late: scenes ask before the art is registered */ }
  return id;
}
// Id for a game pose ('jay_idle', 'jay_sell', ...) in an outfit. Poses that are one picture (box, soot) come back unchanged.
export function dress(pose, eq) { const p = POSES[pose.slice(4)]; return !p || !eq || !(eq.head || eq.face || eq.neck || eq.fit || eq.feet) ? pose : figure(...p, eq, { thing: p[0] === 'offer' ? 'bag' : '' }); }

const JAY = {};
for (const [pose, [body, face]] of Object.entries(POSES)) for (const bare of [false, true]) JAY[`jay_${pose}${bare ? '_nohat' : ''}`] = { w: 200, h: 260, get layers() { return layers(body, face, {}, { bare, thing: body === 'offer' ? 'bag' : '' }); } };
JAY.jay_head = { w: 100, h: 100, layers: [['jh_idle', -16, -9, .71], ['gear_own', -16, -9, .71]] };
export { JAY };
