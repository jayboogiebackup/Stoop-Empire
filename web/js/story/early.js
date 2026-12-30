// Story, part one: the alley and the park. Script in STORY.md, shared pieces in kit.js, player in cutscene.js.
import { clamp, lerp, seg, inn, out, io, back, boing, spring, rand, noise, alleySet, movingBox, INK, CREAM, TAU } from '../cutscene.js';
import { has, register } from '../sprites.js';
import { view, path, put, actor, walk, crowd, squash, lob, say, word, card, park, skies, lamp, bench, tinCan, wet, sirens, tint, torch, mix } from './kit.js';

// ---------- props ----------
const st = `stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;
const limb = (d, c, w) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 12}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const SK = '#a5653c', SK2 = '#7d4627', HI = '#c4854f', MO = '#8a5533', MO2 = '#6b3d22', OR = '#ff8a2b', YE = '#ffbc1f', YE2 = '#d97f0c';
const spokes = [0, 45, 90, 135].map(a => `<path d="M0 -20 V20" transform="rotate(${a})" stroke="#d8d4f2" stroke-width="2.500"/>`).join('');
export const EARLY_ART = {
  st_wheel: { w: 66, h: 66, svg: `<g transform="translate(33 33)"><circle r="24.500" fill="none" stroke="${INK}" stroke-width="15"/><circle r="24.500" fill="none" stroke="#4a4668" stroke-width="7"/>${spokes}<circle r="4.500" fill="${INK}"/></g>` },
  st_table: { w: 240, h: 124, svg: `<g ${st}><path d="M22 100 L18 120 M218 100 L222 120" stroke-width="10"/><path d="M16 18 L10 106 C30 114 46 100 64 108 C84 116 100 100 120 108 C140 116 158 100 176 108 C194 114 212 102 230 106 L224 18 Z" fill="#ff4545"/><path d="M52 20 L46 104 M188 20 L194 104" stroke="#c01f3a" stroke-width="16"/><rect x="5" y="5" width="230" height="17" rx="6" fill="#fff3d6"/></g>` },
  // Mo (left, orange) and Jay (right, yellow) shake on it
  st_shake: { w: 420, h: 220, svg: `<g stroke-linejoin="round" stroke-linecap="round">${limb('M-30 190 L120 112', MO, 44)}${limb('M-30 190 L82 132', OR, 62)}<path d="M66 98 L104 164" stroke="${INK}" stroke-width="32"/><path d="M66 98 L104 164" stroke="#e06a12" stroke-width="20"/>
    <path d="M118 78 C140 50 176 44 204 56 L222 118 C200 142 150 150 122 134 Z" fill="${MO}" stroke="${INK}" stroke-width="6"/>
    ${limb('M450 190 L300 112', SK, 44)}${limb('M450 190 L338 132', YE, 62)}<path d="M354 98 L316 164" stroke="${INK}" stroke-width="32"/><path d="M354 98 L316 164" stroke="${YE2}" stroke-width="20"/>
    <path d="M306 84 C284 54 244 50 212 62 C188 72 170 90 160 110 C152 126 164 142 182 140 C222 150 276 154 302 138 Z" fill="${SK}" stroke="${INK}" stroke-width="6"/><path d="M290 82 C268 64 236 64 214 74" fill="none" stroke="${HI}" stroke-width="7"/>
    <path d="M196 116 C186 118 176 124 172 132 M222 110 C214 114 208 120 206 128" fill="none" stroke="${SK2}" stroke-width="5"/>
    ${[[178, 138], [204, 146], [230, 149], [256, 146]].map(([x, y]) => `<path d="M${x} ${y + 12} C${x - 2} ${y - 4} ${x + 4} ${y - 14} ${x + 10} ${y - 20}" fill="none" stroke="${INK}" stroke-width="29"/><path d="M${x} ${y + 12} C${x - 2} ${y - 4} ${x + 4} ${y - 14} ${x + 10} ${y - 20}" fill="none" stroke="${MO}" stroke-width="18"/><path d="M${x + 6} ${y - 14} l5 -7" stroke="#d8a27c" stroke-width="7"/>`).join('')}
    ${limb('M150 72 C176 46 204 44 232 62', MO, 21)}${limb('M276 66 C252 40 222 34 196 44', SK, 21)}<path d="M206 42 l-10 3" stroke="#e0ab84" stroke-width="8"/></g>` },
  // one fist, one palm, one message
  st_fists: { w: 420, h: 230, svg: `<g stroke-linejoin="round" stroke-linecap="round">${limb('M450 226 L330 140', YE, 66)}<path d="M352 104 L312 172" stroke="${INK}" stroke-width="34"/><path d="M352 104 L312 172" stroke="${YE2}" stroke-width="22"/>
    <path d="M318 96 C306 70 270 50 238 56 L214 150 C236 182 292 184 316 158 Z" fill="${SK}" stroke="${INK}" stroke-width="6"/>
    ${limb('M-30 226 L92 140', YE, 66)}<path d="M66 104 L108 172" stroke="${INK}" stroke-width="34"/><path d="M66 104 L108 172" stroke="${YE2}" stroke-width="22"/>
    <path d="M104 92 C116 66 160 54 196 60 C226 64 236 86 236 116 C236 150 222 168 190 170 C154 174 116 170 106 152 Z" fill="${SK}" stroke="${INK}" stroke-width="6"/><path d="M122 88 C140 74 168 70 188 74" fill="none" stroke="${HI}" stroke-width="8"/>
    <path d="M196 88 C208 90 214 94 218 100 M196 112 C208 112 214 116 220 122 M192 136 C204 136 212 140 216 146" fill="none" stroke="${SK2}" stroke-width="6"/>
    ${limb('M142 140 C160 128 176 124 196 126', SK, 24)}
    ${[[74, 0], [98, 6], [122, 6], [146, -2]].map(([y, d]) => limb(`M292 ${y - 8} C262 ${y - 16} 236 ${y - 12} ${222 - d} ${y}`, SK, 19)).join('')}</g>` },
  st_cart: { w: 200, h: 130, svg: `<g ${st}><circle cx="44" cy="106" r="17" fill="#4a4668"/><circle cx="156" cy="106" r="17" fill="#4a4668"/><circle cx="44" cy="106" r="4" fill="#ffc21a" stroke-width="3"/><circle cx="156" cy="106" r="4" fill="#ffc21a" stroke-width="3"/><path d="M14 36 H184 V96 C184 101 181 104 176 104 H22 C17 104 14 101 14 96 Z" fill="#e8323f"/><path d="M16 56 H182" stroke-width="15" stroke-linecap="butt"/><path d="M17 56 H181" stroke="#ffc21a" stroke-width="8" stroke-linecap="butt"/><rect x="8" y="24" width="182" height="15" rx="5" fill="#fff3d6"/><path d="M78 96 C78 70 118 70 118 96 Z" fill="#ffc04a"/><path d="M82 78 C86 66 110 66 114 78" fill="none" stroke="#5fd43a" stroke-width="6"/><path d="M30 74 H52 M30 86 H44 M146 74 H168 M154 86 H168" stroke="#ff9a8c" stroke-width="5"/></g>` },
  st_note: { w: 60, h: 60, svg: `<path d="M20 44 V12 L46 6 V38" fill="none" ${st}/><circle cx="14" cy="46" r="8" fill="${INK}"/><circle cx="40" cy="40" r="8" fill="${INK}"/>` }
};
register(EARLY_ART);
export const EARLY = {};
