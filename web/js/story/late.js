// Story, part three: docks, grow house, warehouse, mansion, crown, island. Script in STORY.md, shared pieces in kit.js and kit2.js, player in cutscene.js.
import { clamp, lerp, seg, inn, out, io, back, boing, spring, rand, noise, INK, CREAM, TAU } from '../cutscene.js';
import { register } from '../sprites.js';
import { view, path, put, actor, walk, squash, say, word, card, place, tinCan, skies, mix } from './kit.js';
import { mixJay, holdJay, micro, MICRO, note, rr, poly, blob, path2, cord, at, puffs, spray, shine, flick, steam, party, every, room, pane, endFade, pablo } from './kit2.js';

const FEET = S => S.mid + 196;
const PUFF = ['cs_puff_dust', 'cs_puff_smoke', 'cs_twinkle'];
const CREW = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'];
const st = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const HAND = '#a5653c';
export const LATE_ART = {
  // bow to the left, on a road trailer. deck at y 150, ground at y 318
  st3_yacht: { w: 620, h: 330, svg: `<g ${st}><path d="M250 92 H470 L496 152 H222 Z" fill="#fff"/><path d="M270 104 H352 V134 H254 Z M364 104 H462 L472 134 H364 Z" fill="#2b4a7a"/><path d="M300 92 V62 H430 L444 92 Z" fill="#fff"/><path d="M366 62 V18 M348 34 H386" /><path d="M366 18 L400 30 L366 42 Z" fill="#ff4545"/>
    <path d="M14 142 H596 L586 244 C584 256 578 262 566 262 H150 C92 250 46 206 14 142 Z" fill="#fff"/><path d="M36 178 H594 L590 206 H56 Z" fill="#ff4545" stroke="none"/><path d="M80 226 H588 L586 244 C584 256 578 262 566 262 H150 C122 256 100 244 80 226 Z" fill="#c9d3ec" stroke="none"/><path d="M14 142 H596 L586 244 C584 256 578 262 566 262 H150 C92 250 46 206 14 142 Z" fill="none"/><path d="M10 142 H600" stroke-width="11"/><path d="M12 142 H598" stroke="#ffc21a" stroke-width="5"/>
    <circle cx="300" cy="222" r="9" fill="#7fd8ff"/><circle cx="350" cy="222" r="9" fill="#7fd8ff"/><circle cx="400" cy="222" r="9" fill="#7fd8ff"/><path d="M120 272 H590 V286 H120 Z" fill="#6a628c"/><path d="M180 272 L200 250 M520 272 L506 260" stroke-width="12"/>
    ${[250, 320, 480, 550].map(x => `<circle cx="${x}" cy="296" r="23" fill="#3a3350"/><circle cx="${x}" cy="296" r="8" fill="#c8d0e6"/>`).join('')}</g>` },
  st3_container: { w: 280, h: 190, svg: `<g ${st}><rect x="6" y="6" width="268" height="178" rx="3" fill="#e2632f"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<path d="M${22 + i * 26} 20 V170" stroke="#b8451c" stroke-width="7"/>`).join('')}<path d="M6 16 H274 M6 174 H274" stroke-width="13"/><path d="M8 16 H272 M8 174 H272" stroke="#ff8a55" stroke-width="5"/></g>` },
  st3_candle: { w: 60, h: 100, svg: `<g ${st}><path d="M14 92 H46 M30 92 V58 M12 62 C12 74 48 74 48 62" fill="none" stroke-width="12"/><path d="M14 92 H46 M30 92 V58 M12 62 C12 74 48 74 48 62" fill="none" stroke="#ffc21a" stroke-width="4"/><rect x="25" y="34" width="10" height="28" fill="#fff3d6" stroke-width="4"/></g>`.replace(/stroke-width="5" stroke-linejoin/, 'stroke-linejoin') },
  st3_truck: { w: 340, h: 200, svg: `<g ${st}><path d="M236 60 H286 L320 110 H330 V164 H236 Z" fill="#ffc21a"/><path d="M252 72 H280 L302 108 H252 Z" fill="#7fd8ff"/><rect x="232" y="150" width="104" height="18" rx="4" fill="#4b4470"/><rect x="10" y="150" width="232" height="16" fill="#4b4470"/><circle cx="66" cy="172" r="22" fill="#3a3350"/><circle cx="66" cy="172" r="8" fill="#c8d0e6"/><circle cx="118" cy="172" r="22" fill="#3a3350"/><circle cx="118" cy="172" r="8" fill="#c8d0e6"/><circle cx="286" cy="172" r="22" fill="#3a3350"/><circle cx="286" cy="172" r="8" fill="#c8d0e6"/></g>`.replace(/<g stroke="[^"]*" stroke-width="5"/, `<g stroke="${INK}" stroke-width="5"`) },
  st3_crate: { w: 220, h: 220, svg: `<g ${st}><rect x="8" y="8" width="204" height="204" rx="4" fill="#c9803f"/><path d="M186 10 H210 V210 H186 Z" fill="#a35f2c" stroke="none"/><path d="M30 60 H190 M30 160 H190" stroke="#a35f2c"/><path d="M8 8 H212 V34 H8 Z M8 186 H212 V212 H8 Z M8 34 H34 V186 H8 Z M186 34 H212 V186 H186 Z" fill="#e8a868"/><g fill="${INK}" stroke="none"><circle cx="21" cy="21" r="4"/><circle cx="199" cy="21" r="4"/><circle cx="21" cy="199" r="4"/><circle cx="199" cy="199" r="4"/></g></g>` },
  st3_brick: { w: 110, h: 64, svg: `<g ${st}><path d="M8 20 L28 6 H102 V42 L84 58 H8 Z" fill="#e8694a"/><path d="M84 20 L102 6 V42 L84 58 Z" fill="#a83c28"/><path d="M8 20 H84 V58" fill="none"/><path d="M20 32 H40 M52 44 H70" stroke="#a83c28"/></g>` },
  st3_half: { w: 110, h: 64, svg: `<g ${st}><path d="M42 20 L34 28 L44 36 L34 46 L46 58 H84 L102 42 V6 H58 L48 12 Z" fill="#e8694a"/><path d="M84 20 L102 6 V42 L84 58 Z" fill="#a83c28"/><path d="M44 20 H84 V58" fill="none"/></g>` },
  st3_forklift: { w: 220, h: 190, svg: `<g ${st}><path d="M150 14 V168 M164 14 V168" stroke-width="13"/><path d="M150 14 V168 M164 14 V168" stroke="#8a90b5" stroke-width="4"/><path d="M40 92 V24 H128 V92" fill="none" stroke-width="14"/><path d="M40 92 V24 H128 V92" fill="none" stroke="#4b4470" stroke-width="5"/><path d="M14 92 H140 V158 H14 Z" fill="#ffc21a"/><path d="M14 134 H140 V158 H14 Z" fill="#e08a12" stroke="none"/><path d="M14 92 H140 V158 H14 Z" fill="none"/><circle cx="44" cy="162" r="20" fill="#3a3350"/><circle cx="44" cy="162" r="7" fill="#c8d0e6"/><circle cx="118" cy="162" r="20" fill="#3a3350"/><circle cx="118" cy="162" r="7" fill="#c8d0e6"/><path d="M164 158 H214" stroke-width="12"/><path d="M164 158 H214" stroke="#8a90b5" stroke-width="4"/></g>`.replace(/<g stroke="[^"]*" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">/, `<g ${st}>`) },
  // Jay, by a sculptor who had only heard about him
  st3_statue: { w: 160, h: 230, svg: `<g ${st}><path d="M52 210 V160 H76 V210 M88 210 V160 H112 V210" fill="#c9cde0"/><path d="M40 170 C34 120 46 104 82 104 C118 104 128 120 122 170 Z" fill="#dfe3f2"/><path d="M42 124 C20 116 14 90 24 70 M122 124 C140 130 148 146 140 166" fill="none" stroke-width="24"/><path d="M42 124 C20 116 14 90 24 70 M122 124 C140 130 148 146 140 166" fill="none" stroke="#dfe3f2" stroke-width="13"/><path d="M42 72 C36 24 70 14 90 16 C124 18 128 60 116 84 C108 106 56 108 42 72 Z" fill="#dfe3f2"/><path d="M34 44 C40 6 118 2 124 40 L152 34 C158 46 148 54 122 54 L40 58 Z" fill="#c9cde0"/><circle cx="62" cy="68" r="12" fill="#fff"/><circle cx="98" cy="62" r="7" fill="#fff"/><circle cx="58" cy="70" r="4" fill="${INK}" stroke="none"/><circle cx="100" cy="60" r="3" fill="${INK}" stroke="none"/><path d="M56 90 Q76 82 104 92" fill="none"/><path d="M78 70 L92 82 L76 82" fill="#c9cde0"/></g>` },
  st3_throne: { w: 200, h: 280, svg: `<g ${st}><path d="M40 268 V40 C40 24 60 40 66 20 C76 34 88 30 100 6 C112 30 124 34 134 20 C140 40 160 24 160 40 V268 Z" fill="#ffc21a"/><path d="M144 34 C150 36 160 28 160 40 V268 H144 Z" fill="#e08a12" stroke="none"/><path d="M58 60 H142 V170 H58 Z" fill="#8a1f6a"/><path d="M58 60 L100 115 L142 60 M58 170 L100 115 L142 170" stroke="#b83a94"/><path d="M58 60 H142 V170 H58 Z" fill="none"/><path d="M26 170 H174 V204 H26 Z" fill="#c22f8a"/><path d="M18 134 H50 V268 H18 Z M150 134 H182 V268 H150 Z" fill="#ffd84a"/><circle cx="34" cy="130" r="13" fill="#35d6ff"/><circle cx="166" cy="130" r="13" fill="#35d6ff"/><circle cx="100" cy="36" r="10" fill="#ff4545"/></g>` }
};
// flags drawn by clones of the same path would clash with the outer stroke attributes, so fix duplicates once here
register(LATE_ART);
// Crown's can: the same can, cleaned every day for thirty years
const goldCan = (S, x, y, k, o = {}) => at(S, x, y, [k * (o.sx ?? 1), k * (o.sy ?? 1)], o.rot || 0, () => { if (o.plant) S.ext(o.plant, 0, -54, o.pk ?? 1, { ay: 136 / 140, rot: o.sway || 0 }); path2(S, 'M-33 -52 L-31 -8 Q0 6 31 -8 L33 -52 Z', '#ffd84a', 5); path2(S, 'M14 -48 L30 -50 L28 -8 L14 -4 Z', '#e08a12', 0); path2(S, 'M-22 -40 V-14', null, 5, '#fff6c9'); path2(S, 'M-33 -52 a33 8 0 1 1 66 0 a33 8 0 1 1 -66 0 Z', o.plant || o.soil ? '#4a2a1c' : '#7a4a08', 5); });

// ---------- YACHT CHAD ----------
const fog = (S, t, y, a) => { const { ctx } = S; ctx.save(); ctx.globalAlpha = .55 * a; ctx.fillStyle = '#cfe0f0'; for (let i = 0; i < 9; i++) { const x = ((i * 71 + t * (16 + i * 5)) % 560) - 100; ctx.beginPath(); ctx.ellipse(x, y - 26 - (i % 4) * 44, 110, 34, 0, 0, TAU); ctx.fill(); } ctx.restore(); };
const dock = {
  id: 'dock', dur: 3.7, music: 'none', art: [...PUFF, 'cs_mailbox'], ext: ['bg_growhouse', 'st3_yacht', 'c7', 'jay_idle', mixJay('idle', 'shock')],
  cues: [[.15, S => { S.sfx('cop_in', { pitch: -14 }); S.shake(6); }], [1.1, 'whoosh'], [1.55, S => { S.sfx('crate_open'); S.shake(8); }], [2.05, S => { S.sfx('explosion', { vol: .4 }); S.shake(13); puffs(S, 120, FEET(S) + 10, 10, 1.3); }], [2.35, 'pop'], [2.95, S => { S.sfx('pop'); S.shake(4); }]],
  draw(S, t, s) {
    const y = FEET(S), k = out(seg(t, .95, 2.05)), z = path(t, [[0, 1.12], [2.1, 1.02], [3.6, 1.07]]), hit = seg(t, 1.52, 1.75);
    s.V = view(S, z, 180, S.H / 2 + 20); place(S, 'growhouse', y - 20);
    S.spr('cs_mailbox', 116 - hit * 150, y + 10 - Math.sin(hit * Math.PI) * 120, .8, { ay: 1, rot: -hit * 7 });
    const x = lerp(760, 208, k), roll = Math.sin(t * 9) * .006 * (1 - k) + boing(t - 2.05, .03, 2, 4);
    at(S, x, y + 14, .98, roll, () => { S.ctx.save(); S.ctx.beginPath(); S.ctx.rect(-500, -500, 1100, 326); S.ctx.clip(); actor(S, 'c7', -70, -112 - Math.abs(boing(t - 2.05, 30, 2, 4)), .96, { flip: true }); S.ctx.restore(); S.ext('st3_yacht', 104, 0, 1, { ay: 318 / 330 }); S.text('CTRL ALT YEET', 130, -154 + 24, 1, INK, 0); });
    fog(S, t, y, 1 - seg(t, 1.6, 3.2) * .7);
    actor(S, t > 1.1 ? mixJay('idle', 'shock') : 'jay_idle', 50, y + 76, .82, { rot: k > .2 ? -.05 : 0 });
    S.parts(0);
  },
  over(S, t, s) {
    const y = FEET(S); word(S, 'BWOOOOMP', 180, Math.max(120, y - 330), t - .15, { size: 50, hold: 1.1, col: '#cfe0f0' });
    say(S, 'Bro.', ...s.V(150, y - 300), t - 2.35, { hold: .55, dy: -50 }); say(S, 'BRO.', ...s.V(150, y - 300), t - 2.95, { size: 36, dy: -56 });
  }
};
const marina = {
  id: 'marina', dur: 3.6, music: 'street', art: PUFF, ext: ['bg_growhouse', 'st3_yacht', 'c7', 'jay_idle', 'jay_blink'],
  cues: [[.05, 'whoosh'], [.25, 'pop'], [1.75, 'pop'], [2.36, S => { S.sfx('sting'); S.shake(8); }]],
  draw(S, t, s) {
    const y = FEET(S); s.V = view(S, 1.1 + t * .012, 180, y - 130); place(S, 'growhouse', y - 20); S.ext('st3_yacht', 420, y - 4, 1.25, { ay: 318 / 330 });
    actor(S, 'c7', 252, y + 14, 1.06, { flip: true, rot: Math.sin(t * 3) * .025, sy: 1 + Math.sin(t * 6) * .01 }); actor(S, t > 1.55 && t < 1.7 ? 'jay_blink' : 'jay_idle', 92, y + 26, 1, { sy: 1 + Math.sin(t * 2.4) * .008 });
  },
  over(S, t, s) { const y = FEET(S); say(S, 'I know a guy at every marina.', ...s.V(250, y - 234), t - .25, { hold: 1.45, max: 200, dy: -66 }); say(S, 'This is a cul-de-sac.', ...s.V(96, y - 212), t - 1.75, { max: 160, dy: -68, dx: 20 }); card(S, t - 2.2, 'YACHT CHAD', 'Never seen water. Loves it.', { col: '#1b8fd0', y: S.H - 92 }); }
};

// ---------- DUKE ----------
const duke = {
  id: 'duke', dur: 7.4, music: 'boss', art: PUFF, ext: ['bg_warehouse', 'st3_container', 'st3_candle', 'b5', 'jay_shock', 'jay_idle', mixJay('idle', 'shock'), 'k9'],
  cues: [[.1, 'crate_shake', { vol: .5 }], [1.2, 'whoosh'], [1.5, S => { S.sfx('explosion'); S.shake(24); puffs(S, 214, FEET(S) + 4, 14, 1.8); }], [2.2, S => { S.sfx('crate_open'); S.shake(6); }], [2.45, 'ripe'], [3, 'pop'], [4.65, 'pop'], [5.55, S => { S.sfx('sting'); S.shake(10); }]],
  draw(S, t, s) {
    const { ctx } = S, y = FEET(S), f = t < 1.2 ? io(seg(t, 0, 1.2)) * .42 : lerp(.42, 1, inn(seg(t, 1.2, 1.5))), land = t - 1.5, cy = lerp(y - 640, y + 6, f), open = out(seg(t, 2.15, 2.6));
    s.V = view(S, ...path(t, [[0, [1.04, 180, S.H / 2]], [2.1, [1.04, 180, S.H / 2 + 10]], [2.8, [1.2, 200, y - 120]], [7, [1.26, 204, y - 122]]]));
    place(S, 'warehouse', y - 14);
    const cx = 216, sw = land < 0 ? Math.sin(t * 3) * 5 : 0, W2 = 276, H2 = 190;
    if (land < 1) { const up = Math.max(0, land) * 900; cord(S, [[cx + sw, -400], [cx + sw, cy - H2 - 60 - up]], 5, '#8a90b5', 6); cord(S, [[cx + sw - 90, cy - H2 - up], [cx + sw, cy - H2 - 60 - up], [cx + sw + 90, cy - H2 - up]], 4, '#8a90b5', 6); }
    // shadow says run
    ctx.save(); ctx.globalAlpha = .4 * f; blob(S, cx, y + 8, 140 * f, 15, INK, 0); ctx.restore();
    at(S, cx + sw, cy, [1 + boing(land, .05), 1 - boing(land, .07)], land < 0 ? Math.sin(t * 2.2) * .02 : 0, () => {
      ctx.fillStyle = '#4a1f2a'; ctx.fillRect(-W2 / 2 + 6, -H2 + 6, W2 - 12, H2 - 12); if (open > 0) { S.glow(0, -100, 150, '255,200,110', .8 * open);
        for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? '#5e2836' : '#6d3040'; ctx.fillRect(-W2 / 2 + 8 + i * 29, -H2 + 8, 29, H2 - 16); } S.glow(0, -110, 130, '255,210,120', .6 * open);
        ctx.save(); ctx.beginPath(); ctx.rect(-W2 / 2 + 6, -H2 - 90, W2 - 12, H2 + 84); ctx.clip(); actor(S, 'b5', 18, 22, .84, { sy: 1 + Math.sin(t * 2.4) * .008 }); ctx.restore();
        // white tablecloth. one fish
        path2(S, 'M-104 -66 H92 L100 -6 C80 4 66 -8 44 -2 C20 6 0 -8 -22 -2 C-46 6 -66 -8 -112 -6 Z', '#fffdf4', 5); rr(S, -112, -74, 212, 13, 5, '#fff'); S.ext('st3_candle', -84, -72, .7, { ay: .93 }); for (const fx of [-84]) { const h = 9 + Math.sin(t * 17) * 2; path2At(S, fx, -122, h); } blob(S, 34, -78, 36, 7, '#dfe5f5', 4); path2(S, 'M8 -86 C22 -100 48 -98 56 -86 L68 -96 V-76 L56 -84 C46 -76 22 -76 8 -86 Z', '#7fb8d8', 4); blob(S, 20, -88, 2.5, 2.5, INK, 0); }
      const d = 1 - open; for (const e of [-1, 1]) { const w = W2 / 2 * d; if (w > 4) { ctx.save(); ctx.translate(e * W2 / 2, 0); ctx.scale(-e * Math.max(.02, d), 1); ctx.beginPath(); ctx.rect(0, -H2, W2 / 2, H2); ctx.clip(); S.ext('st3_container', W2 / 2, 0, 1, { ay: 1, sx: W2 / 280, sy: 1 }); ctx.restore(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.strokeRect(e < 0 ? -W2 / 2 : W2 / 2 - w, -H2 + 4, w, H2 - 8); } else rr(S, e < 0 ? -W2 / 2 - 34 : W2 / 2 - 4, -H2 + 2, 38, H2 - 4, 2, '#c9501f'); }
      ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.strokeRect(-W2 / 2 + 3, -H2 + 3, W2 - 6, H2 - 6);
      if (open < .1) S.text('DUKE', 0, -H2 / 2 + 3, 56, '#fff3d6', 12);
    });
    const jump = land > 0 ? Math.abs(boing(land, 60, 1.7, 4)) : 0, run = seg(t, .7, 1.25);
    walk(S, t > .5 && t < 2.5 ? 'jay_shock' : t > 4 ? 'jay_idle' : mixJay('idle', 'shock'), lerp(176, 48, out(run)), y + 62 - jump, .82, run * 4, {});
    S.parts(0);
  },
  over(S, t, s) {
    const y = FEET(S); if (t < 1.3) word(S, '!', ...s.V(170, y - 160), t - .4, { size: 60, hold: .5, col: '#ff4545' });
    say(S, 'I own the water.', ...s.V(236, y - 218), t - 3, { hold: 1.5, dy: -56 }); say(S, "You're standing on a pier.", ...s.V(54, y - 122), t - 4.65, { hold: 2.6, dy: -190, dx: 40, max: 170 });
    card(S, t - 5.4, 'DUKE', 'West Docks. Seafood only.', { col: '#1f6fd0' });
  }
};
const path2At = (S, x, y, h) => at(S, x, y, 1, 0, () => { path2(S, 'M0 -14 C9 -2 7 8 0 8 C-7 8 -9 -2 0 -14 Z', '#ffb02e', 4); S.glow(0, -4, 34, '255,230,150', .5 + h * .02); });

// ---------- GROW HOUSE ----------
const lever = {
  id: 'lever', dur: 3.5, music: 'moody', art: PUFF, ext: [holdJay('none', 'idle'), holdJay('none', 'blink'), 'jay_idle', 'pot_p1', 'p2_2', 'p1_3', 'p6_4', 'pot_p6'],
  cues: [[.3, 'pop'], [1.75, 'tap'], [2.15, S => { S.sfx('explosion', { vol: .5 }); S.sfx('fever_start'); S.shake(15); S.flash(.7, '#c8ffb0'); flick(S, LV, S.mid + 10, 16, '#d6ff7a', 380); }]],
  draw(S, t, s) {
    const { ctx } = S, y = FEET(S), F = y - 34, pull = back(seg(t, 1.95, 2.15), 1.2), on = t > 2.15;
    s.V = view(S, 1.1 + seg(t, 0, 2) * .08 + (on ? .02 * spring(t - 2.15, 4, 5) : 0), 184, y - 136);
    room(S, F, { wall: on ? '#7a5ab8' : '#4a3f78', wall2: on ? '#8564c6' : '#514684', dado: on ? '#4f8a5a' : '#34305c', floor: on ? '#6a5a8a' : '#453a66', floor2: '#3a3058', gap: 40 });
    // the can has its own spotlight now, on its own plinth
    rr(S, 14, F - 40, 72, 62, 3, '#fff3d6'); rr(S, 6, F - 50, 88, 14, 3, '#ffc21a'); S.glow(50, F - 90, 100, '255,170,240', on ? .9 : .4); tinCan(S, 50, F - 49, .84, { plant: 'p1_3', sway: Math.sin(t * 2) * .04 }); cord(S, [[50, -300], [50, F - 232]], 3, '#6a628c', 5); poly(S, [[20, F - 212], [80, F - 212], [64, F - 238], [36, F - 238]], '#8a5fd6');
    // the switch
    rr(S, LV - 52, y - 268, 104, 178, 6, '#ffc21a'); ctx.save(); ctx.beginPath(); ctx.roundRect(LV - 52, y - 268, 104, 178, 6); ctx.clip(); ctx.fillStyle = INK; for (let i = -4; i < 9; i++) { ctx.beginPath(); ctx.moveTo(LV - 70 + i * 26, y - 90); ctx.lineTo(LV - 57 + i * 26, y - 90); ctx.lineTo(LV + 40 + i * 26, y - 268); ctx.lineTo(LV + 27 + i * 26, y - 268); ctx.fill(); } ctx.restore();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.strokeRect(LV - 52, y - 268, 104, 178); rr(S, LV - 38, y - 254, 76, 150, 4, '#6a628c'); rr(S, LV - 7, y - 236, 14, 112, 6, INK, 0);
    S.text('ON', LV, y - 112, 15, on ? '#b6ff6a' : '#a39ac4', 0); S.text('OFF', LV, y - 244, 15, on ? '#a39ac4' : '#ffd0d0', 0);
    const hy = lerp(y - 214, y - 134, pull); cord(S, [[LV, y - 180], [LV, hy]], 11, '#c8d0e6', 9); rr(S, LV - 30, hy - 9, 60, 20, 9, '#ff4545');
    // his hand is on it the whole way down
    const reach = io(seg(t, 1.3, 1.75)), jx = lerp(130, LV - 100, reach), jk = 1.2, jy = lerp(y + 18, hy + 110 * jk, reach);
    const squat = clamp((jy - (y + 18)) / 60, -.4, 1);
    if (t < 1.3) actor(S, t > .9 && t < 1.05 ? holdJay('none', 'blink') : 'jay_idle', jx, y + 18, jk, { sy: 1 + Math.sin(t * 3) * .01 });
    else actor(S, holdJay('none', 'idle'), jx, y + 18, jk, { sy: lerp(1, 1 - squat * .3, reach) });
    if (on) for (let i = 0; i < 4; i++) { ctx.save(); ctx.globalAlpha = .16; ctx.fillStyle = '#ff9af0'; ctx.beginPath(); ctx.moveTo(60 + i * 84, -100); ctx.lineTo(80 + i * 84, -100); ctx.lineTo(150 + i * 84, y + 200); ctx.lineTo(-10 + i * 84, y + 200); ctx.fill(); ctx.restore(); }
    S.parts(1);
  },
  over(S, t, s) { const y = FEET(S); say(S, 'Just a few lamps.', ...s.V(130, y - 270), t - .3, { hold: 1.5, dy: -46 }); word(S, 'KA-CHUNK', 180, y - 336, t - 2.15, { size: 54, col: '#b6ff6a' }); }
};
const LV = 262;
const blackout = {
  id: 'blackout', dur: 5, music: 'none', art: [...PUFF, 'cs_skynight', 'cs_moon'], ext: ['bg_growhouse', 'home_growhouse', 'jay_idle', mixJay('idle', 'shock')],
  cues: [[.5, S => { S.sfx('fever_end', { vol: .6 }); S.shake(4); }], [1.05, 'fever_end', { vol: .6 }], [1.5, 'whoosh'], ...[1.95, 2.15, 2.33, 2.49, 2.63, 2.75, 2.85].map((a, i) => [a, 'click', { pitch: -i }]), [3.05, S => { S.sfx('explosion', { vol: .4 }); S.shake(9); }], [3.7, 'pop']],
  draw(S, t, s) {
    const { ctx } = S, y = FEET(S), wide = io(seg(t, 1.45, 1.95)), d1 = seg(t, .5, .56), d2 = seg(t, 1.05, 1.11), d3 = seg(t, 3.05, 3.12), hum = .85 + .15 * Math.sin(t * 30);
    s.V = view(S, 1);
    if (wide < 1) {
      ctx.save(); const z = lerp(1.05, .36, wide); ctx.translate(180, lerp(S.H / 2, y - 40, wide)); ctx.scale(z, z); ctx.translate(-180, -lerp(S.H / 2 + 20, y, wide)); ctx.globalAlpha = 1 - seg(wide, .75, 1);
      place(S, 'growhouse', y - 14, { night: Math.max(d1 * .5, d2) });
      house(S, t, 120, y - 34, 1.24, hum); ctx.restore();
      if (wide > .1) { ctx.save(); ctx.globalAlpha = wide; }
    }
    if (wide > .1) {
      // the whole city, going out like a birthday cake
      const G = y + 10; S.sky(['#0a0726', '#1a1048', '#35205f']); S.stars(t, G - 80, .4 + .6 * d3); S.spr('cs_moon', 70, G - 380, .7);
      for (const [dx, dy, k] of [[-40, -30, 1.12], [60, 0, .96]]) S.spr('cs_skynight', 180 + dx, G + dy, k, { ay: 1 });
      for (let i = 0; i < 7; i++) { const off = seg(t, [1.95, 2.15, 2.33, 2.49, 2.63, 2.75, 2.85][i], [1.95, 2.15, 2.33, 2.49, 2.63, 2.75, 2.85][i] + .05); if (off > 0) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = mix('#ffffff', '#2a1f58', off); const x = i % 2 ? 410 - (i >> 1) * 62 : -50 + (i >> 1) * 62; ctx.fillRect(x - 31, G - 400, 62.5, 400); ctx.restore(); } }
      if (d3 > 0) { ctx.save(); ctx.globalAlpha = d3 * .5; ctx.fillStyle = '#0a0726'; ctx.fillRect(-200, -100, 760, G + 100); ctx.restore(); }
      ctx.fillStyle = '#1a1240'; ctx.fillRect(-200, G - 4, 760, S.H); ctx.fillStyle = INK; ctx.fillRect(-200, G - 6, 760, 5);
      S.glow(180, G - 40, 190 + 30 * d3, '130,255,110', .75 * hum); S.rays(180, G - 50, 420, 14, t * .1, '#b6ff6a', .22 * d3); house(S, t, 180, G + 12, .62, hum);
      if (wide < 1) ctx.restore();
    }
    void d3;
  },
  over(S, t, s) { const y = FEET(S); if (t > .5) word(S, 'pop.', 70, y - 300, t - .5, { size: 34, hold: .8, col: '#8f86c0' }); word(S, 'pop.', 286, y - 250, t - 1.05, { size: 38, hold: .5, col: '#8f86c0' }); say(S, 'Did we do that?', 180, y - 92, t - 3.7, { dy: -56 }); }
};
const house = (S, t, x, y, k, hum) => { S.glow(x, y - 100 * k, 210 * k, '130,255,110', .55 * hum); S.ext('home_growhouse', x, y, k, { ay: 214 / 220 }); S.glow(x - 40 * k, y - 80 * k, 60 * k, '255,120,255', .5 * hum); S.glow(x + 60 * k, y - 50 * k, 80 * k, '200,255,120', .4 * hum); };
const bill = {
  id: 'bill', dur: 4.6, music: 'street', art: [...PUFF, 'cs_fr_plank'], ext: ['bg_growhouse', 'home_growhouse', 'st3_truck', 'jay_idle', 'jay_sad', mixJay('idle', 'shock'), 'c1'],
  cues: [[.2, 'cop_warn', { pitch: 12, vol: .4 }], [.6, 'cop_warn', { pitch: 12, vol: .4 }], [1, 'cop_warn', { pitch: 12, vol: .4 }], [1.35, 'crate_shake'], [2.1, S => { S.sfx('explosion', { vol: .7 }); S.shake(18); puffs(S, 136, FEET(S) + 56, 12, 1.5); }], [2.7, 'pop'], [3.6, 'sad']],
  draw(S, t, s) {
    const { ctx } = S, y = FEET(S), k = io(seg(t, 0, 1.3)), tilt = io(seg(t, 1.35, 1.9)), f = inn(seg(t, 1.75, 2.1)), hit = t - 2.1;
    s.V = view(S, 1.04, 180, S.H / 2 + 24); place(S, 'growhouse', y - 20, { night: .7 }); house(S, t, 90, y - 40, 1.1, .9);
    const tx = lerp(560, 300, k);
    at(S, tx, y + 24, .94, Math.sin(t * 24) * .003 * (1 - k), () => {
      at(S, -150, -46, 1, tilt * .62, () => { rr(S, -4, -96, 232, 92, 3, '#8a90b5'); for (let i = 0; i < 5; i++) { ctx.fillStyle = '#6a7098'; ctx.fillRect(20 + i * 42, -92, 8, 84); } if (f <= 0) letter(S, 104, -128, 1, 0); });
      S.ext('st3_truck', -4, 0, 1, { ay: 194 / 200 });
    });
    if (f > 0) letter(S, lerp(236, 136, f), lerp(y - 210, y + 24, f), 1, lerp(-.5, -.06, f) + boing(hit, .08), hit);
    actor(S, hit > .2 && t < 3.5 ? mixJay('idle', 'shock') : t > 3.5 ? 'jay_sad' : 'jay_idle', 38, y + 92 - (hit > 0 ? Math.abs(boing(hit, 50, 1.7, 4.5)) : 0), .84);
    S.parts(0);
  },
  over(S, t, s) { const y = FEET(S); if (t < 1.3) word(S, 'BEEP', 262, y - 230, (t - .2) % .4, { size: 34, col: '#ffd21f' }); say(S, 'Only the envelope is heavy.', ...s.V(48, y - 104), t - 2.7, { hold: 1.7, dy: -196, dx: 70, max: 180 }); }
};
const letter = (S, x, y, k, rot, hit = -1) => at(S, x, y, [k, k * (1 - boing(hit, .1))], rot, () => { rr(S, -112, -70, 224, 136, 5, '#fffdf4', 6); path2(S, 'M-110 -66 L0 14 L110 -66', null, 5); rr(S, -100, 26, 92, 28, 3, '#fff', 0); S.text('ELECTRIC', -54, 44, 20, '#e5203c', 0); S.text('$$$', 66, 42, 28, '#2f9e2f', 0); blob(S, 0, 12, 15, 15, '#ff4545', 4); });

// ---------- HUSTLE-BOT ----------
const lab = (S, y) => { room(S, y - 34, { wall: '#3f7f6a', wall2: '#478a74', dado: '#6a4a9a', floor: '#5a4a7a', floor2: '#4b3d68', trim: '#b6ff6a', gap: 46 }); for (const x of [40, 150, 260, 360]) { S.glow(x, y - 330, 70, '255,170,240', .35); cord(S, [[x, -300], [x, y - 372]], 3, '#6a628c', 5); poly(S, [[x - 30, y - 348], [x + 30, y - 348], [x + 15, y - 372], [x - 15, y - 372]], '#8a5fd6'); } };
const crateLogo = (S, x, y, k, o = {}) => at(S, x, y, [k * (o.sx ?? 1), k * (o.sy ?? 1)], o.rot || 0, () => { S.ext('st3_crate', 0, 0, 1, { ay: 212 / 220 }); rr(S, -76, -150, 152, 62, 4, '#fff3d6', 4); S.text('HUSTLE', 0, -134, 26, '#7a2fc0', 0); S.text('BOT', 14, -106, 26, '#e5203c', 0); at(S, -42, -106, .34, 0, () => { rr(S, -30, -26, 60, 44, 8, '#8a90b5', 8); blob(S, -11, -6, 6, 6, '#5dff8a', 0); blob(S, 11, -6, 6, 6, '#5dff8a', 0); }); });
const unbox = {
  id: 'unbox', dur: 3.4, music: 'street', art: PUFF, ext: ['c1', 'jay_idle', mixJay('idle', 'shock'), 'st3_crate'],
  cues: [[.25, 'pop'], [1.6, 'pop'], [2.2, S => { S.sfx('crate_shake'); S.shake(6); }], [2.55, S => { S.sfx('crate_shake'); S.shake(8); }], [2.9, S => { S.sfx('crate_shake'); S.shake(11); }]],
  draw(S, t, s) {
    const y = FEET(S), q = t > 2.2 ? Math.sin(t * 60) * .03 * (1 + (t - 2.2)) : 0; s.V = view(S, 1.08 + seg(t, 2, 3.4) * .1, 184, y - 134); lab(S, y);
    crateLogo(S, 196, y + 4 - (q ? Math.abs(Math.sin(t * 26)) * 8 : 0), 1.02, { rot: q });
    actor(S, t > 2.2 ? mixJay('idle', 'shock') : 'jay_idle', 46, y + 50, .92);
    actor(S, 'c1', 308, y + 54, .94, { flip: true });
    // the manual, held in the hand that is not on the handlebar, the wrong way up
    at(S, 340 + 38, y - 104, 1, .12, () => { rr(S, -70, -34, 62, 74, 3, '#fff'); });
    at(S, 366, y - 118, 1, Math.sin(t * 3) * .03 + .06, () => { rr(S, -92, -36, 70, 86, 3, '#fffdf4'); S.ctx.save(); S.ctx.translate(-57, 6); S.ctx.rotate(Math.PI); S.text('MANUAL', 0, -26, 15, '#e5203c', 0); rr(S, -20, -14, 40, 30, 6, '#8a90b5', 4); blob(S, -8, -2, 4, 4, '#5dff8a', 0); blob(S, 8, -2, 4, 4, '#5dff8a', 0); S.ctx.restore(); });
  },
  over(S, t, s) { const y = FEET(S); say(S, 'Step one: do not panic.', ...s.V(300, y - 172), t - .25, { hold: 1.2, max: 180, dy: -92, dx: -40 }); say(S, "It's upside down.", ...s.V(54, y - 168), t - 1.6, { dy: -110, dx: 60 }); }
};
const hustle = {
  id: 'hustle', dur: 5.6, music: 'fever', art: [...PUFF, 'cs_burst', 'cs_fr_plank'], ext: ['c8', 'c1', 'jay_idle', 'jay_sell', mixJay('idle', 'shock'), 'jay_sad', 'st3_crate', 'bag_p1', 'fx_bill', 'fx_coin', 'fx_leaf'],
  cues: [[.02, S => { S.sfx('explosion'); S.shake(22); S.flash(.9); for (let i = 0; i < 9; i++) S.emit('cs_fr_plank', 188, FEET(S) - 100, { vx: rand(-420, 420), vy: rand(-620, -200), g: 900, rot: rand(6), vr: rand(-9, 9), s0: .7, life: 1.3, pop: false, layer: 1 }); }], [.3, 'unlock'], [.6, 'pop'], [1.75, 'whoosh'], [2.1, 'sell'], [2.4, 'cash_big', { vol: .6 }], [2.9, 'pop'], [3.35, S => { S.sfx('plant'); S.shake(7); }], [3.75, 'sell'], [4.2, 'pop']],
  draw(S, t, s) {
    const y = FEET(S), pop = back(seg(t, .02, .35), 1.6), beep = Math.sin(t * 9) * .025, turn = t > 2.7;
    s.V = view(S, 1.1, 184, y - 138); lab(S, y); if (t < .5) S.spr('cs_burst', 188, y - 100, .4 + out(t * 2) * 1.1, { rot: t, alpha: 1 - seg(t, .3, .5) });
    S.rays(188, y - 130, 420, 14, t * .4, '#b6ff6a', .25 * (1 - seg(t, 1, 2)));
    actor(S, 'c1', 318, y + 48, .92, { flip: true, rot: t > 2.1 && t < 2.9 ? Math.sin(t * 16) * .03 : 0 });
    actor(S, 'c8', 186, y + 6 - Math.abs(Math.sin(t * 6)) * 5, 1.04 * pop, { flip: turn, rot: beep, sx: 2 - pop });
    const jx = 52, box = t > 3.35;
    actor(S, box ? (t > 4.1 ? 'jay_sad' : mixJay('idle', 'shock')) : t > .1 && t < 1 ? mixJay('idle', 'shock') : 'jay_idle', jx, y + 50, .92, squash(t - 3.35, .12));
    // sold to Mo; then the packaging, sold to Jay
    const g = (a, b, id, x0, y0, x1, y1) => { const k = seg(t, a, b); if (k > 0 && k < 1) put(S, id, lerp(x0, x1, k), lerp(y0, y1, k) - Math.sin(k * Math.PI) * 50, .46, { rot: k * 5 }); };
    g(1.75, 2.1, 'bag_p1', 236, y - 124, 290, y - 60); g(2.05, 2.4, 'fx_bill', 290, y - 60, 236, y - 130); g(3.5, 3.85, 'fx_bill', 90, y - 40, 146, y - 120); if (t > 2.1) S.ext('bag_p1', 278, y - 48, .42);
    const c = inn(seg(t, 3.05, 3.35)); if (t > 3.05) crateLogo(S, lerp(150, 66, c), lerp(y - 330, y + 84, c), .56, squash(t - 3.35, .14));
    S.parts(1);
  },
  over(S, t, s) {
    const y = FEET(S);
    say(S, 'FIRST ONE IS FREE.', ...s.V(186, y - 252), t - .6, { hold: 1.15, fill: '#d6ffd9', dy: -42 }); say(S, 'THAT WAS THE SECOND ONE.', ...s.V(190, y - 252), t - 1.85, { hold: 1, fill: '#d6ffd9', dy: -54, max: 190 });
    say(S, 'BOX. ONE OWNER.', ...s.V(180, y - 252), t - 2.95, { hold: 1.15, fill: '#d6ffd9', dy: -42 }); say(S, '...Nice box.', ...s.V(60, y - 166), t - 4.2, { dy: -60, dx: 20 });
  }
};

// ---------- GRIT ----------
const mill = (S, t, y) => {
  const { ctx } = S; S.sky(['#2a1230', '#6a2433', '#c2542a', '#ffb04a']); S.glow(180, y - 60, 320, '255,150,50', .6);
  for (const [x, w, h] of [[20, 44, 380], [92, 36, 300], [300, 50, 420], [356, 40, 320]]) { rr(S, x - w / 2, y - h, w, h, 0, '#4a2438'); rr(S, x - w / 2 - 6, y - h, w + 12, 16, 2, '#6a3448'); }
  poly(S, [[-40, y - 30], [-40, y - 180], [40, y - 230], [40, y - 180], [120, y - 230], [120, y - 180], [200, y - 230], [200, y - 180], [280, y - 230], [280, y - 180], [420, y - 250], [420, y - 30]], '#5c2a3c', 6);
  for (let i = 0; i < 5; i++) { rr(S, 4 + i * 80, y - 140, 40, 44, 0, Math.sin(t * 5 + i * 2) > -.6 ? '#ffb02e' : '#e07a1a'); ctx.fillStyle = INK; ctx.fillRect(22 + i * 80, y - 140, 4, 44); }
  ctx.fillStyle = '#4b3a48'; ctx.fillRect(-200, y - 34, 760, S.H); ctx.fillStyle = INK; ctx.fillRect(-200, y - 37, 760, 6); ctx.fillStyle = '#5e4a5a'; ctx.fillRect(-200, y - 31, 760, 10);
};
const grit = {
  id: 'grit', dur: 6.2, music: 'boss', art: PUFF, ext: ['b6', 'b6_mad', 'st3_brick', 'st3_half', 'jay_idle', 'jay_sad', mixJay('idle', 'shock')],
  cues: [[.05, S => { S.sfx('cop_in', { pitch: 9 }); for (const x of [20, 300]) for (let i = 0; i < 6; i++) steam(S, x, S.mid - 200, { delay: i * .1, s1: .9 }); }], [1.1, 'whoosh'], [1.5, S => { S.sfx('crate_open'); S.sfx('crit'); S.shake(13); spray(S, GX, FEET(S) - 186, 14, ['#e8694a', '#a83c28', '#ffd0b8'], 300); }], [1.95, 'crate_shake'], [2.3, 'crate_shake'], [2.65, 'crate_shake'], [3, 'pop'], [4, 'pop'], [4.75, S => { S.sfx('sting'); S.shake(10); }]],
  draw(S, t, s) {
    const y = FEET(S), chew = t > 1.5 && t < 2.9 ? Math.sin(t * 18) : 0, up = io(seg(t, .5, 1.1)), bite = seg(t, 1.25, 1.5), give = io(seg(t, 2.9, 3.25));
    s.V = view(S, ...path(t, [[0, [1.02, 180, S.H / 2]], [.9, [1.24, 214, y - 170]], [2.7, [1.3, 212, y - 172]], [3.1, [1.12, 180, y - 134]]]));
    mill(S, t, y); S.parts(0);
    const bx = [[84, y - 60], [150, y - 184], [190, y - 190], [132, y - 92]];
    actor(S, 'b6', GX, y + 10, 1.12, { rot: -.05 * bite * (1 - seg(t, 1.5, 1.7)), sy: 1 - chew * .015, sx: 1 + chew * .012 });
    // the brick lives in his free hand: hip, mouth, hip, offer
    const p = t < 1.5 ? [lerp(GX - 104, GX - 34, up), lerp(y - 58, y - 188, up)] : [lerp(GX - 34, GX - 118, io(seg(t, 1.6, 1.9))), lerp(y - 188, y - 66 - give * 26, io(seg(t, 1.6, 1.9)))]; void bx;
    S.ext(t < 1.5 ? 'st3_brick' : 'st3_half', p[0], p[1], .8, { rot: t < 1.5 ? up * -.2 : -.1 + give * .1 });
    if (t < 1.1 || t > 1.85) { const { ctx } = S; for (const [w, c] of [[17, INK], [9, '#c98a5f']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(p[0] + 34, p[1] - 6 + i * 11); ctx.lineTo(p[0] + 18, p[1] - 6 + i * 11); } ctx.stroke(); } }
    actor(S, t > 1.5 && t < 3.8 ? mixJay('idle', 'shock') : t > 3.8 ? 'jay_sad' : 'jay_idle', 50, y + 50, .92, t > 1.5 ? squash(t - 1.5, .08) : {});
    S.parts(1);
  },
  over(S, t, s) { const y = FEET(S); word(S, 'TWEEEET', 180, Math.max(118, y - 400), t - .05, { size: 46, hold: .9, col: '#fff3d6' }); word(S, 'CRONCH', 128, y - 330, t - 1.5, { size: 56, hold: .9, col: '#ff8a2b' }); say(S, 'Lunch. Want half?', ...s.V(GX - 10, y - 300), t - 3, { hold: 1.7, dy: -42 }); say(S, "I'm good.", ...s.V(56, y - 168), t - 4, { hold: 1.7, dy: -50 }); card(S, t - 4.6, 'GRIT', 'Iron Hill. Eats the competition.', { col: '#c2541a' }); }
};
const GX = 226;

// ---------- WAREHOUSE ----------
function hall(S, t, F, full = 0) {
  const { ctx } = S; ctx.fillStyle = '#3d5c86'; ctx.fillRect(-300, -300, 960, F + 300); ctx.fillStyle = '#466795'; for (let i = -6; i < 16; i++) ctx.fillRect(i * 44, -300, 14, F + 300);
  for (let i = 0; i < 4; i++) { const x = 20 + i * 108; ctx.fillStyle = '#ffe9a8'; rr(S, x - 28, F - 420, 56, 70, 0, '#bfe6ff'); ctx.fillStyle = INK; ctx.fillRect(x - 2, F - 420, 4, 70); ctx.fillRect(x - 28, F - 387, 56, 4); ctx.save(); ctx.globalAlpha = .13; ctx.fillStyle = '#eafaff'; ctx.beginPath(); ctx.moveTo(x - 28, F - 420); ctx.lineTo(x + 28, F - 420); ctx.lineTo(x + 120, F + 200); ctx.lineTo(x + 10, F + 200); ctx.fill(); ctx.restore(); }
  rr(S, -200, F - 462, 760, 16, 0, '#ff8a2b'); ctx.fillStyle = INK; for (let i = 0; i < 18; i++) ctx.fillRect(-190 + i * 44, F - 459, 16, 10);
  ctx.fillStyle = '#7a86a8'; ctx.fillRect(-300, F, 960, 900); ctx.fillStyle = INK; ctx.fillRect(-300, F - 4, 960, 6); ctx.strokeStyle = '#66718f'; ctx.lineWidth = 4; ctx.beginPath(); for (let i = -6; i < 14; i++) { ctx.moveTo(180 + (i * 60 - 180) * .7, F); ctx.lineTo(180 + (i * 60 - 180) * 2.2, F + 420); } for (const d of [50, 130, 250]) { ctx.moveTo(-300, F + d); ctx.lineTo(660, F + d); } ctx.stroke(); void full;
}
const doors = {
  id: 'doors', dur: 5.6, music: 'none', art: PUFF, ext: [holdJay('sprout', 'idle'), holdJay('sprout', 'shock'), 'jay_idle', 'jay_blink', 'pot_p1', 'p1_3', 'p1_2'],
  cues: [[.15, S => { S.sfx('crate_shake'); S.shake(8); }], [.5, 'crate_shake'], [.85, 'crate_shake'], [1.3, 'unlock'], ...Array.from({ length: 11 }, (_, i) => [1.95 + i * .19, 'tap', { vol: .8 - i * .03, pitch: 3 }]), [4.3, S => { S.sfx('ripe', { pitch: 5 }); S.sfx('tap'); }], [4.65, 'pop']],
  draw(S, t, s) {
    const { ctx } = S, F = S.mid + 120, op = io(seg(t, .15, 1.3)), w = seg(t, 1.85, 4.05), set = t > 4.3;
    s.V = view(S, path(t, [[0, 1.25], [1.7, 1], [4.05, 1], [4.5, 1.6]]), ...path(t, [[0, [180, F - 60]], [1.7, [180, S.H / 2]], [4.05, [180, S.H / 2]], [4.5, [186, F - 10]]]));
    hall(S, t, F);
    // one can. one man. eleven thousand square metres
    const x = lerp(-10, 150, w), y = F + 54, k = .34;
    if (t < 1.6) { S.glow(180, F, 260, '255,250,220', .8 * op); actor(S, holdJay('sprout', t > .9 ? 'shock' : 'idle'), 180, F + 60, .5); ctx.save(); ctx.globalAlpha = .25; blob(S, 180, F + 64, 60, 9, INK, 0); ctx.restore(); }
    else { ctx.save(); ctx.globalAlpha = .25; blob(S, x + 4, y + 2, 26, 5, INK, 0); ctx.restore(); walk(S, set ? (t > 5 && t < 5.15 ? 'jay_blink' : 'jay_idle') : holdJay('sprout', 'idle'), x, y, k, set ? 0 : w * 11, {}); }
    if (set) { ctx.save(); ctx.globalAlpha = .25; blob(S, 192, y + 2, 18, 4, INK, 0); ctx.restore(); tinCan(S, 190, y + 1, .28, { plant: 'p1_3', sway: Math.sin(t * 2) * .05, ...squash(t - 4.3, .2) }); }
    // the doors themselves
    if (op < 1) for (const d of [-1, 1]) { const x0 = 180 + d * op * 300; ctx.fillStyle = '#c8402f'; ctx.fillRect(d < 0 ? x0 - 500 : x0, -300, 500, 1700); ctx.fillStyle = '#a02c22'; for (let i = 0; i < 12; i++) ctx.fillRect(x0 + d * (20 + i * 38) - 6, -300, 12, 1700); ctx.fillStyle = INK; ctx.fillRect(x0 - (d < 0 ? 7 : 0), -300, 7, 1700); rr(S, x0 + d * 26 - 8, F - 60, 16, 70, 5, '#ffc21a'); }
  },
  over(S, t, s) { const y = S.mid + 174; if (t > 1.9 && t < 4.2) { const i = Math.floor((t - 1.95) / .19), a = (t - 1.95) % .19 + .06; if (i >= 0 && i < 11) word(S, i % 2 ? 'tep' : 'tup', ...s.V(lerp(-10, 150, i / 11) - 10, y - 116 - (i % 2) * 14), a, { size: 20, hold: .28, col: CREAM }); } say(S, 'Cozy.', ...s.V(150, y - 80), t - 4.65, { dy: -50, dx: -10 }); }
};
const conga = {
  id: 'conga', dur: 5, music: 'fever', art: PUFF, ext: ['shelf_warehouse', 'st3_forklift', 'st3_crate', 'jay_cheer', ...CREW, 'pot_p1', 'p1_4', 'fx_bill', 'fx_leaf', 'fx_coin', 'bag_p3', 'bag_p4', 'bag_p5', 'cs_crate', 'p5_4', 'p4_4', 'p6_4', 'pot_p4', 'pot_p5', 'pot_p6', 'pab', 'pab2'],
  cues: [[.02, S => { S.sfx('milestone'); S.shake(16); S.flash(.9); party(S, 180, S.mid + 60, 30); }], [1, 'cash_big'], [2, 'combo'], [3, 'cash_big'], [4.7, 'whoosh']],
  tick(S, t, s, dt) { every(s, 'b', dt, .5, () => { S.sfx('plant', { vol: .6 }); S.shake(2.5); }); },
  draw(S, t, s) {
    const F = S.mid + 40, beat = Math.abs(Math.sin(t * TAU)), { ctx } = S; s.V = view(S, 1.03 + seg(t, 0, 5) * .05 + (1 - beat) * .01, 180, S.H / 2 + 6); hall(S, t, F, 1);
    // stock to the rafters
    for (let r0 = 0; r0 < 3; r0++) { const y = F - 20 - r0 * 118; rr(S, -40, y, 440, 13, 2, '#ff8a2b'); for (let i = 0; i < 7; i++) { const x = 6 + i * 58, q = (i * 3 + r0 * 5) % 4; if (q === 0) S.ext('st3_crate', x, y + 2, .4, { ay: 1 }); else { const p = ['p4', 'p5', 'p6'][q - 1]; S.ext(p + '_4', x, y - 30, .66, { ay: 136 / 140, rot: Math.sin(t * TAU + i) * .05 }); S.ext('pot_' + p, x, y + 2, .5, { ay: 1 }); } } }
    for (const x of [-10, 118, 246, 372]) rr(S, x - 6, F - 300, 12, 316, 0, '#ffb25a');
    // the can kept its spot. everything else goes round it
    const fx = ((t * 120) % 620) - 130; at(S, fx, F + 74, .8, 0, () => { S.ext('st3_forklift', 0, 0, 1, { ay: 182 / 190 }); S.ext('st3_crate', 82, -26 - beat * 4, .5, { ay: 1 }); }); at(S, 490 - ((t * 90) % 620), F + 66, [-.72, .72], 0, () => { S.ext('st3_forklift', 0, 0, 1, { ay: 182 / 190 }); S.ext('st3_crate', 82, -40, .5, { ay: 1 }); });
    const y = F + 196; rr(S, 150, y - 104, 60, 26, 3, '#fff3d6'); S.glow(180, y - 130, 90, '220,255,150', .7); tinCan(S, 180, y - 103, .66, { plant: 'p1_4', sway: Math.sin(t * TAU) * .06 });
    const line = ['jay_cheer', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8']; for (let i = line.length - 1; i >= 0; i--) { const x = -60 + t * 84 + 130 - i * 66 + 60, kick = Math.sin(t * TAU + i * .5); if (x < 460) actor(S, line[i], x, y + 24 - Math.max(0, kick) * 16 + (i % 2) * 5, .74, { rot: kick * .09 }); }
    pablo(S, -60 + t * 84 + 250, y - 90 + Math.sin(t * 5) * 8, .56, t, { fly: true }); void ctx; S.parts(0); S.parts(1);
  },
  over(S, t) { word(S, 'CONGA!', 180, Math.max(110, S.mid - 280), t - .3, { size: 58, hold: 4, col: '#ff3d9a' }); endFade(S, t, 4.75, 5); }
};

// ---------- THE JUDGE ----------
const court = {
  id: 'court', dur: 7.2, music: 'boss', art: [...PUFF, 'cs_skydawn', 'cs_sun', 'cs_skynight', 'cs_moon'], ext: ['b7', 'b7_mad', 'jay_idle', mixJay('idle', 'shock'), 'k4', 'k5'],
  cues: [[.7, 'whoosh'], [1, S => { S.sfx('explosion', { vol: .7 }); S.shake(16); }], [1.25, 'pop'], [2.5, 'pop'], [3.5, 'pop'], [4.5, 'whoosh'], [4.8, S => { S.sfx('explosion'); S.sfx('crate_open'); S.shake(26); puffs(S, 180, FEET(S) + 40, 12, 1.5); }], [5.4, S => { S.sfx('sting'); S.shake(8); }]],
  draw(S, t, s) {
    const { ctx } = S, y = FEET(S), G = y + 30, hit2 = t - 4.8, sag = hit2 > 0 ? back(seg(hit2, 0, .3), 2) * 18 : 0;
    s.V = view(S, ...path(t, [[0, [1.02, 180, S.H / 2 + 10]], [1.1, [1.16, 184, y - 130]], [4.4, [1.2, 184, y - 130]], [5, [1.06, 180, y - 90]]]));
    skies(S, t, G - 20, .55); ctx.fillStyle = '#4a4a9a'; ctx.fillRect(-200, G - 20, 760, S.H); ctx.fillStyle = '#6a68b8'; for (let i = 0; i < 16; i++) ctx.fillRect(noise(i) * 420 - 30 + Math.sin(t + i) * 8, G + 70 + noise(i + 5) * 150, 40, 4);
    // the bridge is the court. budget cuts
    for (const x of [-30, 390]) { rr(S, x - 16, y - 420, 32, 800, 0, '#8a3f5a', 6); } for (let i = 0; i < 9; i++) { const u = i / 8, x = -30 + u * 420, h = y - 400 + Math.sin(u * Math.PI) * 330; cord(S, [[x, h], [x, y + 20]], 3, '#b86a80', 5); } ctx.lineWidth = 15; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(-30, y - 400); ctx.quadraticCurveTo(180, y + 260, 390, y - 400); ctx.stroke(); ctx.lineWidth = 7; ctx.strokeStyle = '#d97f96'; ctx.stroke();
    for (const d of [-1, 1]) at(S, d < 0 ? -60 : 420, y + 20, [d < 0 ? 1 : -1, 1], 0, c => { c.rotate(sag * .0042); rr(S, 0, 0, 240, 30, 0, '#9aa0c0', 6); c.fillStyle = '#7a80a6'; c.fillRect(3, 18, 234, 9); });
    if (hit2 > 0) { path2At3(S, 180, y + 20 + sag, sag); }
    const bang = (a) => { const k = t - a; return k < -.3 ? 0 : k < 0 ? -io(seg(k, -.3, -.1)) * .5 + inn(seg(k, -.1, 0)) * 1.9 : 1.4 * (1 - io(seg(k, .15, .5))); }, b = t < 3 ? bang(1) : bang(4.8), jx = 246;
    actor(S, hit2 > 0 && hit2 < 1.5 ? 'b7_mad' : 'b7', jx, y - 26 + sag * .7, 1.02, { rot: clamp(b, -.5, 1.4) * -.07, sy: 1 - Math.max(0, b) * .03 });
    // bench: a desk with a flag of paper
    rr(S, 176, y - 92 + sag * .7, 150, 112, 3, '#8b4d30'); rr(S, 188, y - 72 + sag * .7, 126, 76, 3, '#a8623c', 4); rr(S, 166, y - 106 + sag * .7, 170, 18, 4, '#c9803f'); path2(S, `M251 ${y - 60 + sag * .7} v40 M233 ${y - 50 + sag * .7} h36 M233 ${y - 50 + sag * .7} l-9 18 h18 Z M269 ${y - 50 + sag * .7} l-9 18 h18 Z`, null, 4, '#ffc21a');
    // hammer, big, coming down on the desk
    at(S, 176, y - 112 + sag * .7, 1, lerp(-1.2, 0, clamp(b < 0 ? 0 : b / 1.4)) + .02, () => { cord(S, [[70, -10], [0, -14]], 9, '#c9803f', 8); rr(S, -24, -36, 40, 42, 5, '#a35f2c'); rr(S, -28, -30, 8, 30, 2, '#ffc21a', 4); });
    actor(S, t > 1 && t < 2.4 || hit2 > 0 ? mixJay('idle', 'shock') : 'jay_idle', 70, y + 22 + sag * .6 - (hit2 > 0 ? Math.abs(boing(hit2, 40, 1.7, 4)) : 0) - Math.abs(boing(t - 1, 16, 1.7, 5)), .96);
    S.parts(0);
  },
  over(S, t, s) {
    const y = FEET(S); say(S, 'GUILTY!', ...s.V(222, y - 316), t - 1.25, { hold: 1.2, size: 34, dy: -48 }); say(S, 'Of what?', ...s.V(76, y - 208), t - 2.5, { hold: .95, dy: -54 }); say(S, "We'll see.", ...s.V(222, y - 316), t - 3.5, { hold: 1.2, dy: -44 });
    word(S, 'KRAK', 130, y - 250, t - 4.8, { size: 60, hold: .8, col: '#ffd21f' }); card(S, t - 5.25, 'THE JUDGE', 'Highbridge. Appeals denied.', { col: '#5a35b0' });
  }
};
const path2At3 = (S, x, y, a) => at(S, x, y, 1, 0, () => { const { ctx } = S; ctx.fillStyle = '#4a4a9a'; ctx.beginPath(); ctx.moveTo(-10 - a * .3, -30); ctx.lineTo(2, -6); ctx.lineTo(-8, 8); ctx.lineTo(3, 36); ctx.lineTo(10, 36); ctx.lineTo(6, 6); ctx.lineTo(16, -8); ctx.lineTo(10 + a * .3, -30); ctx.closePath(); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); });

// ---------- MANSION ----------
const gates = {
  id: 'gates', dur: 4.4, music: 'cutscene', art: PUFF, ext: ['bg_mansion', 'home_mansion', 'st3_statue', 'jay_idle', 'jay_sad', 'c1', 'c2'],
  cues: [[.1, S => { S.sfx('unlock'); }], [.4, 'crate_shake', { vol: .5 }], [1.7, 'whoosh'], [2.1, 'pop'], [3.05, 'pop']],
  tick(S, t, s, dt) { every(s, 'w', dt, .05, () => { for (const d of [-1, 1]) S.emit('dot', 180 + d * 4, FEET(S) - 246, { vx: d * rand(20, 60), vy: rand(-150, -100), g: 420, s0: rand(.5, .9), life: 1, col: '#8fe6ff', floor: FEET(S) - 30 }); }); },
  draw(S, t, s) {
    const { ctx } = S, y = FEET(S), op = io(seg(t, .3, 1.4)); s.V = view(S, ...path(t, [[0, [1.02, 180, S.H / 2 + 10]], [1.5, [1.02, 180, S.H / 2 + 10]], [2, [1.24, 180, y - 150]], [4.2, [1.28, 180, y - 150]]]));
    place(S, 'mansion', y - 20); S.ext('home_mansion', 180, y - 44, 1.38, { ay: 214 / 220 });
    // fountain
    blob(S, 180, y + 2, 116, 26, '#e9e2ff', 6); blob(S, 180, y - 4, 100, 19, '#5fd0f5', 4); rr(S, 158, y - 62, 44, 60, 3, '#d5cdea'); blob(S, 180, y - 60, 50, 12, '#e9e2ff', 5); S.ext('st3_statue', 180, y - 58, .88, { ay: 212 / 230 }); S.parts(0);
    const j = out(seg(t, .9, 1.7)); actor(S, t > 2.05 ? 'jay_sad' : 'jay_idle', lerp(-70, 58, j), y + 50, .86, { rot: t > 2 ? .03 : 0 }); actor(S, 'c1', lerp(440, 306, j), y + 54, .84, { flip: true });
    for (const d of [-1, 1]) at(S, d < 0 ? -14 : 374, y + 96, [d < 0 ? 1 - op * .86 : -(1 - op * .86), 1], 0, () => { for (let i = 0; i < 7; i++) { const h = 330 + Math.sin(i / 6 * Math.PI * .5) * 70; cord(S, [[10 + i * 29, 0], [10 + i * 29, -h]], 6, '#ffc21a', 7); poly(S, [[4 + i * 29, -h], [16 + i * 29, -h], [10 + i * 29, -h - 22]], '#ffd84a', 4); } cord(S, [[6, -60], [190, -60]], 7, '#ffc21a', 7); cord(S, [[6, -270], [190, -270]], 7, '#ffc21a', 7); blob(S, 97, -165, 38, 38, '#ffc21a', 6); S.text('J', 97, -162, 46, '#8a1f6a', 0); });
    void ctx;
  },
  over(S, t, s) { const y = FEET(S); say(S, 'Is that... me?', ...s.V(66, y - 142), t - 2.1, { hold: .85, dy: -100, dx: 10 }); say(S, "No. That's handsome.", ...s.V(300, y - 140), t - 3.05, { dy: -100, dx: -20, max: 170 }); }
};
const TILE = [['#8fd8e8', '#7cc8da'], ['#ffb3cf', '#f29cbc'], ['#c9f0a8', '#b4e08f'], ['#ffd98a', '#f0c66c'], ['#cdb8ff', '#b9a0f5']];
const BD = [0, .62, 1.14, 1.56, 1.9, 2.16, 2.38, 2.56, 2.72, 2.86, 4.5];
const baths = {
  id: 'baths', dur: 4.5, music: 'street', art: [...PUFF, 'cs_toilet', 'cs_duck'], ext: ['jay_idle', mixJay('idle', 'shock'), 'jay_sad', 'c1'],
  cues: [...BD.slice(0, 10).map((a, i) => [a + .02, S => { S.sfx('whoosh', { vol: .7 }); S.sfx('tap', { pitch: i }); S.shake(2); }]), [2.9, S => { S.sfx('sting'); S.shake(7); }], [3.1, 'pop']],
  draw(S, t, s) {
    let i = 0; while (i < 9 && BD[i + 1] <= t) i++; const mo = i === 9, a = t - BD[i], y = FEET(S), F = y - 34, [c, d] = TILE[i % 5], { ctx } = S, op = out(seg(a, 0, .14));
    s.V = view(S, (mo ? 1.12 : 1.06) + a * .03, 180, y - 130); ctx.fillStyle = c; ctx.fillRect(-200, -300, 760, F + 300); ctx.fillStyle = d; for (let q = 0; q < 26; q++) for (let r0 = -4; r0 < 14; r0++) if ((q + r0) % 2) ctx.fillRect(r0 * 44, F - 44 - q * 44, 44, 44);
    ctx.fillStyle = '#fff'; ctx.fillRect(-200, F, 760, 900); ctx.fillStyle = '#d5d9ea'; for (let q = 0; q < 8; q++) for (let r0 = -4; r0 < 12; r0++) if ((q + r0) % 2) ctx.fillRect(r0 * 60 - q * 9, F + q * 36, 60, 36); ctx.fillStyle = INK; ctx.fillRect(-200, F - 3, 760, 6);
    rr(S, 26, F - 250, 96, 78, 6, '#dff4ff', 6); path2(S, `M44 ${F - 190} L78 ${F - 236}`, null, 5, '#fff');
    if (mo) { // clawfoot tub, foam, best friend, bike
      ctx.save(); ctx.beginPath(); ctx.rect(-100, -300, 600, F + 300 - 30); ctx.clip(); actor(S, 'c1', 188, y + 6 + Math.sin(t * 5) * 2, 1.04, { flip: true, rot: Math.sin(t * 6) * .02 }); ctx.restore();
      path2T(S, 186, y - 82, () => { for (let q = 0; q < 9; q++) blob(S, -96 + q * 24, -4 - (q % 3) * 7 - Math.sin(t * 3 + q) * 2, 20, 18, '#fff', 4); path2(S, 'M-124 2 H124 C126 60 106 78 70 80 H-70 C-106 78 -126 60 -124 2 Z', '#fff', 6); path2(S, 'M92 14 H112 C112 50 98 66 68 68 C86 56 92 40 92 14 Z', '#d5d9ea', 0); rr(S, -134, -8, 268, 15, 7, '#fff'); for (const e of [-78, 78]) rr(S, e - 9, 78, 18, 14, 4, '#ffc21a', 5); }); S.spr('cs_duck', 296, y - 104, .5, { rot: Math.sin(t * 3) * .1 });
    } else { S.spr('cs_toilet', 226, y + 8, 1, { ay: 1, flip: i % 2 > 0 }); rr(S, 148, F - 150, 34, 30, 4, '#fff', 5); }
    actor(S, mo ? mixJay('idle', 'shock') : i > 5 ? 'jay_sad' : 'jay_idle', 52 + (1 - op) * -26, y + 34, .96, { rot: (1 - op) * .1 });
    const w = 380 * (1 - op); if (w > 2) { rr(S, 370 - w, -100, w + 60, 1200, 0, '#e9dcc0', 6); blob(S, 370 - w + 26, F - 100, 9, 9, '#ffc21a', 5); }
    s.i = i;
  },
  over(S, t, s) {
    const y = FEET(S), i = s.i || 0, n = i < 9 ? i + 1 + (i > 5 ? (i - 5) * 2 : 0) : 17; if (i < 9) { word(S, 'BATHROOM', 180, Math.max(110, y - 390), t, { size: 38, col: CREAM, rot: -.03 }); word(S, String(n), 180, Math.max(110, y - 390) + 62, t - BD[i], { size: 74, col: '#ffd21f' }); }
    else { word(S, 'BATHROOM 17', 180, Math.max(110, y - 390), t - BD[9], { size: 42, col: '#ffd21f', rot: -.03 }); say(S, 'OCCUPIED!', ...s.V(196, y - 232), t - 3.1, { size: 30, dy: -46 }); }
  }
};
const path2T = (S, x, y, f) => at(S, x, y, 1, 0, f);
const slumber = {
  id: 'slumber', dur: 5.4, music: 'moody', art: [...PUFF, 'cs_boxback', 'cs_boxfront', 'cs_skynight', 'cs_moon'], ext: ['jay_blink', ...CREW.slice(1, 7).map(c => c + '_head'), 'c1_head', 'c8_head', 'pot_p1', 'p1_4', 'pab2', 'st2_cap', 'jay_head'],
  cues: [[.2, 'smooth'], [1.3, 'mix_stir', { speed: .1, vol: .3 }], [2.3, 'pop'], [3.3, 'pop'], [4.9, 'whoosh', { vol: .4 }]],
  draw(S, t, s) {
    const { ctx } = S, F = S.mid + 90, y = F + 90, k = io(seg(t, .1, 3.6)); s.V = view(S, lerp(1, 1.42, k), 180, lerp(S.H / 2, y - 40, k));
    ctx.fillStyle = '#5a2f6e'; ctx.fillRect(-300, -300, 960, F + 300); ctx.fillStyle = '#66387c'; for (let i = 0; i < 10; i++) ctx.fillRect(-60 + i * 52, -300, 22, F + 300);
    for (const x of [40, 180, 320]) { ctx.save(); ctx.beginPath(); ctx.moveTo(x - 38, F - 50); ctx.lineTo(x - 38, F - 270); ctx.arc(x, F - 270, 38, Math.PI, 0); ctx.lineTo(x + 38, F - 50); ctx.closePath(); ctx.save(); ctx.clip(); ctx.fillStyle = '#2a1a60'; ctx.fillRect(x - 40, F - 320, 80, 280); S.spr('cs_skynight', x + (180 - x) * .4, F - 30, .7, { ay: 1 }); if (x === 40) S.spr('cs_moon', x, F - 262, .4); ctx.restore(); ctx.lineWidth = 15; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = '#ffc21a'; ctx.stroke(); ctx.restore(); }
    for (const x of [110, 250]) { rr(S, x - 13, F - 340, 26, 344, 0, '#e9dcf5'); rr(S, x - 20, F - 14, 40, 18, 3, '#ffc21a'); rr(S, x - 20, F - 352, 40, 18, 3, '#ffc21a'); }
    // a chandelier worth more than the alley
    const cy = F - 372; cord(S, [[180, -300], [180, cy]], 4, '#ffc21a', 6); path2At4(S, 180, cy, t);
    ctx.fillStyle = '#7a4a8a'; ctx.fillRect(-300, F, 960, 900); ctx.fillStyle = '#87559a'; for (let i = 0; i < 7; i++) for (let j = -4; j < 10; j++) if ((i + j) % 2) ctx.fillRect(j * 62 - i * 14, F + i * 34, 62, 34); ctx.fillStyle = INK; ctx.fillRect(-300, F - 3, 960, 6);
    ctx.save(); ctx.globalAlpha = .13; ctx.fillStyle = '#cfd8ff'; for (const x of [40, 180, 320]) { ctx.beginPath(); ctx.moveTo(x - 38, F); ctx.lineTo(x + 38, F); ctx.lineTo(x + 86, F + 260); ctx.lineTo(x - 30, F + 260); ctx.fill(); } ctx.restore();
    // and in the middle of all that: the box
    rr(S, 280, y - 60, 46, 62, 3, '#fff3d6'); rr(S, 272, y - 70, 62, 14, 3, '#ffc21a'); S.glow(303, y - 100, 60, '220,255,150', .5); tinCan(S, 303, y - 69, .54, { plant: 'p1_4', sway: Math.sin(t * 1.5) * .04 });
    at(S, 160, y + 8, 1.06, 0, () => { ctx.save(); ctx.globalAlpha = .3; blob(S, 0, 2, 140, 13, INK, 0); ctx.restore(); ctx.translate(-130, -186); S.spr('cs_boxback', 0, 0, 1, { ax: 0, ay: 0 });
      ctx.save(); ctx.beginPath(); ctx.rect(36, 34, 188, 132); ctx.clip(); const br = i => Math.sin(t * 1.9 + i * .8) * 2.5; [['c4_head', 66, 72, .56, -.2], ['c5_head', 116, 66, .56, .1], ['c6_head', 170, 72, .56, .22], ['c3_head', 206, 98, .5, .3], ['c2_head', 58, 122, .56, -.15], ['c7_head', 200, 138, .5, .25]].forEach(([id, x, h, z, r0], i) => S.ext(id, x, h + br(i), z, { rot: r0 }));
      S.ext('c1_head', 156, 126 + br(6), .62, { rot: .12 }); ctx.save(); ctx.beginPath(); ctx.rect(40, 0, 180, 180); ctx.clip(); actor(S, 'jay_blink', 106, 272 + br(3), .76, { rot: -.07 }); ctx.restore(); ctx.restore();
      S.spr('cs_boxfront', 0, 0, 1, { ax: 0, ay: 0 }); path2(S, 'M34 150 C70 140 90 158 130 148 C170 140 190 158 226 148 V178 H34 Z', '#5a3fd0', 5); rr(S, 74, 154, 22, 18, 2, '#ff8a2b', 3); rr(S, 150, 156, 22, 18, 2, '#ffc21a', 3); });
    actor(S, 'c8', 330, y + 60, .0001); pablo(S, 128, y - 184, .5, t, { wear: () => S.ext('st2_cap', 0, -4, .5, { ay: .9, rot: .1 }) });
    for (let i = 0; i < 3; i++) { const q = (t * .4 + i / 3) % 1; ctx.save(); ctx.globalAlpha = Math.sin(q * Math.PI); S.text('Z', 226 + q * 34 + Math.sin(q * 8) * 6, y - 176 - q * 80, 16 + q * 18, '#cfe0ff'); ctx.restore(); }
  },
  over(S, t, s) { const y = S.mid + 180; say(S, 'Whose elbow is that?', ...s.V(204, y - 70), t - 2.3, { hold: .95, dy: -110, dx: 20, max: 160 }); say(S, 'Best room in the house.', ...s.V(140, y - 90), t - 3.3, { dy: -104, dx: 10, max: 180 }); endFade(S, t, 5.15, 5.4); }
};
const path2At4 = (S, x, y, t) => at(S, x, y, 1, Math.sin(t * .9) * .02, () => { S.glow(0, 20, 170, '255,230,150', .6); path2(S, 'M-74 14 C-70 44 70 44 74 14 M-44 10 C-40 30 40 30 44 10 M0 -8 V44', null, 12); path2(S, 'M-74 14 C-70 44 70 44 74 14 M-44 10 C-40 30 40 30 44 10 M0 -8 V44', null, 5, '#ffc21a'); for (const e of [-74, -44, 0, 44, 74]) { rr(S, e - 4, -8, 8, 20, 2, '#fff3d6', 3); blob(S, e, -14, 4, 7, '#ffe27a', 3); poly(S, [[e, 36 + (e ? 0 : 14)], [e + 6, 46 + (e ? 0 : 14)], [e, 58 + (e ? 0 : 14)], [e - 6, 46 + (e ? 0 : 14)]], '#bfe6ff', 3); } });

// ---------- CROWN ----------
function penthouse(S, t, y, dawn = 0) {
  const { ctx } = S; skies(S, t, y - 60, 1 - dawn);
  // window wall
  ctx.save(); ctx.globalAlpha = .16; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(210, -100); ctx.lineTo(270, -100); ctx.lineTo(120, y); ctx.fill(); ctx.restore();
  for (const x of [-10, 118, 242, 370]) rr(S, x - 7, -100, 14, y + 70, 0, mix('#3a2a5c', '#a8623c', dawn)); rr(S, -100, y - 330, 560, 13, 0, mix('#3a2a5c', '#a8623c', dawn));
  ctx.fillStyle = mix('#2c1a4a', '#b0607a', dawn); ctx.fillRect(-200, y - 40, 760, S.H); ctx.fillStyle = INK; ctx.fillRect(-200, y - 43, 760, 6); ctx.fillStyle = mix('#3a2560', '#d08a90', dawn); for (let i = 0; i < 6; i++) for (let j = -3; j < 8; j++) if ((i + j) % 2) ctx.fillRect(j * 70 - i * 16, y - 36 + i * 36, 70, 36);
  // red carpet
  poly(S, [[140, y - 38], [262, y - 38], [360, y + 260], [70, y + 260]], '#c01f4a', 5);
}
const chair = {
  id: 'chair', dur: 8, music: 'none', art: [...PUFF, 'cs_skydawn', 'cs_skynight', 'cs_sun', 'cs_moon'], ext: ['b8', 'st3_throne', holdJay('can', 'idle'), holdJay('can', 'sad'), holdJay('can', 'blink')],
  cues: [...[.3, .65, 1, 1.35].map(a => [a, 'tap', { pitch: -4 }]), [1.9, 'pop'], [3.7, 'whoosh', { vol: .5 }], [4.2, S => { S.sfx('ripe'); S.sfx('rare', { vol: .6 }); shine(S, 262, FEET(S) - 92, 10, 60); }], [4.9, 'pop'], [6.2, S => { S.music('boss'); }], [6.36, S => { S.sfx('sting'); S.shake(10); }]],
  draw(S, t, s) {
    const y = FEET(S), w = seg(t, .1, 1.5); s.V = view(S, ...path(t, [[0, [1, 180, S.H / 2]], [1.7, [1.06, 180, S.H / 2 + 10]], [3.5, [1.1, 190, y - 130]], [4.3, [1.34, 224, y - 128]], [6, [1.34, 224, y - 128]], [6.4, [1.08, 180, y - 110]]])); penthouse(S, t, y);
    S.glow(220, y - 150, 200, '255,200,90', .35); S.ext('st3_throne', 224, y - 4, 1.25, { ay: 268 / 280 });
    rr(S, 280, y - 72, 62, 68, 3, '#5a35b0'); rr(S, 272, y - 82, 78, 14, 3, '#ffc21a');
    actor(S, 'b8', 216, y - 2, .98, { sy: 1 + Math.sin(t * 1.9) * .008 });
    // the can, under a cloth nobody was allowed to ask about
    const lift = seg(t, 3.7, 4.15); if (t > 4) { S.rays(311, y - 108, 90, 10, t * .5, '#fff3a8', .5); S.glow(311, y - 108, 70, '255,240,170', .8); } goldCan(S, 311, y - 82, .62);
    if (lift < 1) at(S, 311 + lift * 60, y - 82 - lift * 150, 1, lift * .8, () => { path2(S, 'M-32 2 C-34 -30 -26 -46 0 -48 C26 -46 34 -30 32 2 C20 -8 12 6 0 -2 C-12 6 -20 -8 -32 2 Z', '#ff4545', 5); path2(S, 'M-12 -30 C-10 -18 -14 -10 -12 -4 M10 -34 V-8', null, 4, '#b81f38'); });
    walk(S, holdJay('can', t > 5.1 ? 'sad' : t > 3 && t < 3.15 ? 'blink' : 'idle'), lerp(-60, 62, w), y + 56, .92, w * 4, { sy: 1 + Math.sin(t * 2.4) * .008 }); S.parts(1);
  },
  over(S, t, s) { const y = FEET(S); say(S, 'I had a tin can once too.', ...s.V(204, y - 296), t - 1.9, { hold: 1.75, max: 200, dy: -56 }); say(S, "It's empty.", ...s.V(70, y - 164), t - 4.9, { hold: 1.2, dy: -60 }); card(S, t - 6.2, 'CROWN', 'Crown Square. One chair.', { col: '#c98a12' }); }
};
const heir = {
  id: 'heir', dur: 4.8, music: 'none', art: [...PUFF, 'cs_skydawn', 'cs_skynight', 'cs_sun', 'cs_moon'], ext: ['b8', 'b8_mad', 'st3_throne', 'jay_idle', 'jay_blink', ...CREW],
  cues: [[.5, 'pop'], [1.7, 'pop'], [2.4, 'crate_shake', { vol: .4 }], [3.2, 'pop']],
  draw(S, t, s) {
    const y = FEET(S); s.V = view(S, 1.04 + seg(t, 0, 4.8) * .07, 180, S.H / 2 + 24); penthouse(S, t, y, seg(t, 1, 4.8) * .35);
    S.glow(190, y - 150, 210, '255,200,90', .4); S.ext('st3_throne', 190, y - 4, 1.2, { ay: 268 / 280 });
    [['c5', 20, -4, .62], ['c7', 78, -12, .62], ['c6', 318, -4, .64], ['c8', 266, -14, .6], ['c4', 356, 14, .66], ['c3', -8, 34, .68]].forEach(([id, x, d, k], i) => actor(S, id, x, y + d, k, { flip: x > 180, sy: 1 + Math.sin(t * 2.3 + i) * .01 }));
    // Crown, standing, for the first time in years, a head shorter
    actor(S, 'b8', 290, y + 58, .7, { sy: 1 + Math.sin(t * 1.9) * .008 }); actor(S, t > 1.3 && t < 1.45 || t > 3 && t < 3.15 ? 'jay_blink' : 'jay_idle', 122, y + 62, .92, { sy: 1 + Math.sin(t * 2.4) * .008 }); actor(S, 'c2', 46, y + 86, .7); actor(S, 'c1', 216, y + 118, .74, { flip: true });
  },
  over(S, t, s) { const y = FEET(S); say(S, 'Well? Sit.', ...s.V(278, y - 128), t - .5, { hold: 1, dy: -120, dx: 10 }); say(S, 'Nah. Chairs are lonely.', ...s.V(126, y - 156), t - 1.7, { hold: 1.35, dy: -84, max: 180 }); say(S, 'I call the chair.', ...s.V(210, y - 34), t - 3.2, { dy: 190, dx: -10 }); }
};
const twocans = {
  id: 'twocans', dur: 5.6, music: 'cutscene', art: [...PUFF, 'cs_skydawn', 'cs_skynight', 'cs_sun', 'cs_moon', 'cs_seed'], ext: ['pot_p1', 'p1_1', 'p1_2', 'p8_1', 'p8_2', 'jay_idle', 'jay_blink', 'jay_cheer', holdJay('none', 'idle'), 'b8'],
  cues: [[.35, S => { S.sfx('plant'); S.shake(3); }], [1, 'whoosh', { vol: .5 }], [1.35, 'plant'], [1.65, 'plant'], [2.5, S => { S.sfx('ripe'); S.sfx('unlock'); }], [2.95, S => { S.sfx('grow'); S.sfx('ripe'); shine(S, 144, TY(S) - 70, 9, 70); }], [3.2, S => { S.sfx('grow'); S.sfx('ripe', { pitch: 4 }); shine(S, 224, TY(S) - 70, 9, 70); }], [3.7, 'pop']],
  draw(S, t, s) {
    const { ctx } = S, Y = TY(S), dawn = io(seg(t, 1.8, 3.6)), y = Y + 40; s.V = view(S, 1.02 + io(seg(t, 0, 4)) * .1, 184, S.H / 2 + 14);
    skies(S, t, Y - 30, 1 - dawn); for (const x of [-14, 184, 380]) rr(S, x - 7, -120, 14, Y + 140, 0, mix('#3a2a5c', '#a8623c', dawn));
    S.glow(184, Y - 50, 220, '255,230,150', .5 * dawn);
    // the two of them, either side, for once at the same height
    actor(S, t < 1.7 ? holdJay('none', 'idle') : t > 4.2 && t < 4.5 ? 'jay_blink' : 'jay_idle', 34, y + 130, 1.24, { sy: 1 + Math.sin(t * 2.2) * .006 }); actor(S, 'b8', 338, y + 140, 1.14, { sy: 1 + Math.sin(t * 1.9 + 1) * .006 });
    rr(S, 74, Y, 232, 24, 4, mix('#7a4526', '#d98a4a', dawn)); ctx.fillStyle = mix('#5a3018', '#b5642c', dawn); ctx.fillRect(77, Y + 14, 226, 8); rr(S, 92, Y + 24, 196, S.H, 0, mix('#4a2a5a', '#a04a70', dawn));
    const drop = inn(seg(t, .05, .35)); const g1 = t - 2.95, g2 = t - 3.2, pl = (q, a, b) => q < 0 ? null : q > .8 ? b : a, z = q => q > .8 ? 1 : back(seg(q, 0, .3), 3);
    goldCan(S, 224, Y + 1, .98, { soil: t > 1.65, plant: pl(g2, 'p1_1', 'p1_2'), pk: 1.1 * z(g2), sway: Math.sin(t * 2 + 1) * .04 }); tinCan(S, 144, lerp(Y - 260, Y + 1, drop), .98, { plant: pl(g1, 'p1_1', 'p1_2'), pk: 1.1 * z(g1), sway: Math.sin(t * 2) * .04, ...squash(t - .35, .14) });
    for (const [a, x] of [[1, 144], [1.3, 224]]) { const k = seg(t, a, a + .35); if (k > 0 && k < 1) S.spr('cs_seed', lerp(100, x, k), lerp(Y - 60, Y - 56, k) - Math.sin(k * Math.PI) * 80, .3, { rot: k * 9 }); }
    S.parts(0); S.parts(1);
  },
  over(S, t, s) { const Y = TY(S); say(S, 'Now water it.', ...s.V(58, Y - 120), t - 3.7, { dy: -70, dx: 40 }); endFade(S, t, 5.3, 5.6); }
};
const TY = S => S.mid + 116;

// ---------- ISLAND ----------
const sea = (S, t, y) => { place(S, 'island', y, { x: 150 }); };
const PARTY = [['c4', 22, -6, .62], ['c6', 80, -12, .6], ['c8', 262, -10, .62], ['c7', 322, -4, .64], ['c5', 48, 48, .7], ['c3', 292, 52, .7], ['b8', 344, 96, .62], ['c2', 14, 104, .74], ['k2_happy', 232, 104, .72]];
const beach = {
  id: 'beach', dur: 4, music: 'fever', art: PUFF, ext: ['bg_island', 'home_island', ...CREW, 'b8', 'k2_happy', 'jay_cheer', 'pab', 'pab2', 'gear_shades'],
  cues: [[.05, 'milestone'], [.5, 'customer_happy'], [1.7, S => { S.sfx('sad', { pitch: -9 }); S.shake(5); }], [2, 'pop'], [2.7, 'pop']],
  tick(S, t, s, dt) { if (t > 1.7 && t < 2.3) every(s, 'c', dt, .07, () => steam(S, 324, FEET(S) - 268, { s1: .6, vy: -130 })); },
  draw(S, t, s) {
    const y = FEET(S), hop = i => Math.abs(Math.sin(t * 6 + i * .8)) * 13; s.V = view(S, lerp(1.16, 1.03, out(seg(t, 0, 1.2))), 180, S.H / 2 + 14); sea(S, t, y - 26); S.parts(0); S.ext('home_island', 104, y - 36, 1.1, { ay: 214 / 220 });
    PARTY.forEach(([id, x, d, k], i) => actor(S, id, x, y + d - hop(i), k, { flip: id[0] === 'c' && x > 170, rot: Math.sin(t * 6 + i) * .05 })); actor(S, 'c1', 108, y + 112 - hop(4), .76, { rot: Math.sin(t * 6) * .04 }); actor(S, 'jay_cheer', 172, y + 88 - hop(2) * 1.5, .92, { rot: Math.sin(t * 6) * .05 }); pablo(S, 206 + Math.sin(t) * 50, y - 250, .6, t, { fly: true });
  },
  over(S, t, s) { const y = FEET(S); word(S, 'ahem.', 296, y - 330, t - 1.75, { size: 32, hold: .9, col: '#ff8a2b' }); say(S, "It's decorative.", ...s.V(120, y - 74), t - 2.7, { dy: -130, dx: 0 }); }
};
const bury = {
  id: 'bury', dur: 4, music: 'moody', art: PUFF, ext: ['bg_island', holdJay('can', 'idle'), 'jay_idle', 'jay_blink', 'pot_p1', 'p1_1', 'p1_2'],
  cues: [[.75, S => { S.sfx('plant'); spray(S, 224, FEET(S) + 34, 12, ['#ffd98a', '#e8b45a'], 200); }], [1.05, 'plant'], [1.35, 'plant'], [2.1, S => { S.sfx('grow'); S.sfx('ripe'); S.shake(3); shine(S, 224, FEET(S) + 4, 9, 70); }], [2.6, 'pop']],
  draw(S, t, s) {
    const { ctx } = S, y = FEET(S), gx = 224, gy = y + 40; s.V = view(S, ...path(t, [[0, [1.12, 180, y - 110]], [1.2, [1.12, 180, y - 110]], [2.4, [1.5, 206, y - 46]], [4, [1.55, 206, y - 50]]])); sea(S, t, y - 26); S.glow(gx, y - 90, 200, '255,240,190', .3);
    const f = seg(t, .4, .75), sink = seg(t, .9, 1.4), up = t - 2.1;
    blob(S, gx, gy + 2, 46, 11, '#c98f45', 4); ctx.save(); ctx.beginPath(); ctx.rect(gx - 100, gy - 300, 200, 302); ctx.clip(); if (f > 0) tinCan(S, lerp(160, gx, f), lerp(y - 60, gy + 10, f) - Math.sin(f * Math.PI) * 30 + sink * 30, .86, { plant: up > 0 ? up > .7 ? 'p1_2' : 'p1_1' : null, pk: 1.05 * (up > .7 ? 1 : back(seg(up, 0, .3), 3)), sway: Math.sin(t * 2) * .05 }); ctx.restore();
    if (sink > 0) { path2T(S, gx, gy + 4, () => { ctx.scale(1, sink); path2(S, 'M-58 8 C-48 -14 -30 -10 -20 -16 C-6 -8 10 -18 22 -12 C36 -14 50 -10 58 8 Z', '#ffdf9a', 5); path2(S, 'M-34 0 H-14 M14 -2 H32', null, 4, '#d9a85c'); }); }
    actor(S, f > 0 ? t > 1.7 && t < 1.85 ? 'jay_blink' : 'jay_idle' : holdJay('can', 'idle'), 112, y + 44, 1, { rot: f > 0 && t < 1.5 ? .05 + Math.sin(t * 20) * .02 : 0 }); S.parts(1);
  },
  over(S, t, s) { const y = FEET(S); say(S, 'Every empire starts somewhere.', ...s.V(120, y - 182), t - 2.6, { dy: -56, max: 210, dx: 20 }); }
};
const T1 = 4.3;
const encore = {
  id: 'encore', dur: 8.2, music: 'none', art: [...PUFF, ...MICRO, 'cs_burst', 'cs_puff_fire', 'cs_burrito'], ext: ['bg_island', 'jay_idle', 'jay_shock', mixJay('idle', 'shock'), 'c1', 'c2', 'c3', 'c4', 'c7', 'c8', 'pot_p1', 'p1_2', 'pab', 'pab2', 'jay_soot'],
  cues: [[.1, 'whoosh', { vol: .5 }], [1.05, S => { S.sfx('plant'); S.shake(3); }], [1.5, 'ripe', { pitch: 12 }], [1.7, 'pop'], [2.25, 'cop_warn'], [2.4, 'cop_warn'], [2.7, 'whoosh'], [3.3, 'crit'], [3.7, 'crit'], [4, 'crit'],
    [T1, S => { const y = FEET(S); S.sfx('explosion'); S.flash(1.2); S.shake(30); for (let i = 0; i < 24; i++) { const a = rand(TAU), v = rand(160, 460); S.emit(i % 3 ? 'cs_puff_fire' : 'cs_puff_smoke', 250, y - 30, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8 - 60, drag: 3, s0: .5, s1: rand(1, 1.8), life: rand(.6, 1.2), rot: rand(6) }); } spray(S, 250, y, 26, ['#ffdf9a', '#ffd98a', '#e8b45a'], 620); }],
    [5.2, S => { S.sfx('plant'); S.shake(4); }], [5.7, S => { S.sfx('milestone'); S.music('cutscene'); }]],
  draw(S, t, s) {
    const { ctx } = S, y = FEET(S), mx = 252, my = y + 34, b = t - T1, wave = io(seg(t, .1, 1.05)), bk = 1 - out(seg(t, 1.05, 1.9));
    s.V = view(S, ...path(t, [[0, [1.06, 180, S.H / 2 + 14]], [1.2, [1.1, 190, y - 110]], [1.6, [1.5, 226, y - 40]], [2.5, [1.5, 226, y - 40]], [2.75, [1.04, 180, S.H / 2 + 14]], [8, [1.09, 180, S.H / 2 + 20]]]));
    sea(S, t, y - 26);
    if (b < 0) {
      // a wave, delivering
      const wx = lerp(520, 250, wave) + (1 - bk) * 240; ctx.save(); ctx.globalAlpha = .95; path2T(S, wx, y + 50, () => { path2(S, 'M-70 0 C-60 -34 -30 -46 0 -40 C40 -52 120 -50 260 -46 V44 H-40 C-60 34 -74 18 -70 0 Z', '#3fc4dd', 5); path2(S, 'M-62 -4 C-50 -28 -26 -36 0 -30 C40 -42 120 -40 260 -36', null, 7, '#fff'); }); ctx.restore();
      const hot = seg(t, 2.7, T1), q = Math.sin(t * 60) * hot; micro(S, lerp(560, mx, wave) + q * 3, my - (1 - wave) * 14, { k: .52 * (1 + hot * .1), label: t < 1.5 ? '----' : t < 2.7 ? 'HI JAY' : '0:0' + Math.max(0, 3 - Math.floor((t - 2.7) / .53)), col: '#ff6a6a', lit: hot, rot: (1 - wave) * .3 + q * .02, sy: 1 - boing(t - 1.05, .1) });
    }
    // everyone has seen this one before
    const run = i => inn(seg(t, 2.8 + i * .06, 3.7 + i * .06)); [['c4', 40, -6, .62], ['c7', 100, -12, .62], ['c3', 30, 56, .7], ['c8', 150, -4, .6], ['c2', 76, 100, .74], ['c1', 14, 120, .78]].forEach(([id, x, d, k], i) => { const r0 = run(i); if (r0 < 1) walk(S, id, x - r0 * 330, y + d, k, r0 * 9, { flip: id !== 'c2' && r0 > 0, rot: -r0 * .16 }); });
    const jr = inn(seg(t, 3.2, 4.1)); if (jr < 1 && b < 0) walk(S, t > 1.55 ? mixJay('idle', 'shock') : 'jay_idle', 132 - jr * 330, y + 60, .94, jr * 8, { rot: -jr * .16, flip: jr > 0 }); if (t < 3.6) pablo(S, 188, y + 70 - inn(seg(t, 2.9, 3.5)) * 700, .54, t, { fly: t > 2.5, flip: false });
    if (b >= 0) {
      const k = seg(b, 0, .5); blob(S, mx, my, 74, 17, '#7a4a3a', 5); blob(S, mx, my + 2, 54, 11, '#3a2030', 0); if (k < 1) S.spr('cs_burst', mx, y - 40, .3 + out(seg(b, 0, .16)) * 2.2, { rot: t, sx: 1 - inn(k), sy: 1 - inn(k) });
      // survivors: one can, one sprout, unbothered. and him
      tinCan(S, 112, y + 64, .9, { plant: 'p1_2', sway: Math.sin(t * 2) * .05 + boing(b, .5, 1.5, 2) }); if (b > .9) { const f = inn(seg(b, .7, .9)); S.spr('cs_burrito', lerp(300, mx + 6, f), lerp(-100, my - 14, f), .7, { rot: f < 1 ? t * 14 : -.3 }); } const pk = back(seg(b, 1.9, 2.15), 1.5); if (pk > 0) { ctx.save(); ctx.beginPath(); ctx.rect(-100, -200, 700, y + 338); ctx.clip(); actor(S, 'jay_soot', 36, y + 180 + (1 - pk) * 200, .94); ctx.restore(); }
    } else tinCan(S, 206, y + 84, .001);
    S.parts(0); S.parts(1);
  },
  over(S, t, s) {
    const y = FEET(S); say(S, 'No.', ...s.V(134, y - 150), t - 1.7, { hold: .6, size: 32, dy: -40 }); say(S, 'RUN!', ...s.V(134, y - 150), t - 2.7, { hold: .8, size: 40, dy: -52 }); word(S, 'BOOM', 190, y - 260, t - T1, { size: 92, hold: .95, col: '#ff8a2b' });
    if (t > 5.6) { S.caption('TO BE', Math.max(120, S.mid - 240), 52, t - 5.7, { gap: .05 }); S.caption('CONTINUED.', Math.max(120, S.mid - 240) + 58, 56, t - 6.05, { gap: .05, fill: '#ffd21f', tilt: .02 }); } endFade(S, t, 7.85, 8.2);
  }
};
void note; void pane; void HAND; void spring; void put;

export const LATE = { chad: [dock, marina], b5: [duke], growhouse: [lever, blackout, bill], bot: [unbox, hustle], b6: [grit], warehouse: [doors, conga], b7: [court], mansion: [gates, baths, slumber], b8: [chair], king: [heir, twocans], island: [beach, bury, encore] };
