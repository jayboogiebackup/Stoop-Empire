import { register, setPixelScale, preload, ids } from './sprites.js';
import { HEROES } from './art/heroes.js';
import { CUSTOMER_ART } from './art/customers.js';
import { RIVALS_ART } from './art/rivals.js';
import { PLACES } from './art/places.js';
import { PLANTS } from './art/plants.js';
import { ICONS } from './art/icons.js';
import { CUTSCENE_ART } from './art/cutscene_art.js';
import { HIDEOUTS } from './data.js';
import { createGame } from './engine.js';
import { computeLayout } from './layout.js';
import { native } from './native.js';
import { audio } from './audio.js';
import { playIntro, playSkipTown } from './cutscene.js';
import { createStage } from './stage.js';
import { createUI } from './ui.js';

const $ = id => document.getElementById(id);
const app = $('app'), query = new URLSearchParams(location.search);
register(HEROES, CUSTOMER_ART, RIVALS_ART, PLACES, PLANTS, ICONS, CUTSCENE_ART);
setPixelScale(Math.min(2, window.devicePixelRatio || 1));

const game = createGame({ save: native.load() }), s = game.s;
let stage, ui, panel = 'mid', running = true, inCutscene = false, resetting = false;

function relayout() {
  const box = app.getBoundingClientRect(), insets = native.insets();
  document.documentElement.style.setProperty('--sat', insets.top + 'px'); document.documentElement.style.setProperty('--sab', insets.bottom + 'px');
  const l = computeLayout(Math.round(box.width), Math.round(box.height), insets, panel);
  stage.resize(l); ui.resize(l);
}
const host = {
  audio, native,
  setPanel(mode) { panel = mode; relayout(); }, // 'down' (grow room) | 'mid' | 'up'
  setExpanded(on) { host.setPanel(on ? 'up' : 'mid'); },
  get panel() { return panel; },
  save: () => { if (!resetting) native.save(game.serialize()); },
  reset() { resetting = true; native.wipe(); location.reload(); },
  importSave(text) { try { const o = JSON.parse(text); if (o.v !== 3) return false; resetting = true; o.time = Date.now(); native.save(JSON.stringify(o)); location.reload(); return true; } catch { return false; } },
  replayIntro: () => cutscene(playIntro),
  skipTown: () => new Promise(done => { cutscene(playSkipTown, () => { const n = game.prestige(); host.save(); done(n); }); })
};
function applySettings() { audio.setSound(s.settings.sound); audio.setMusic(s.settings.music); native.setHaptics(s.settings.haptics); }
host.applySettings = applySettings;

function cutscene(play, after) {
  inCutscene = true; const el = $('cutscene'); el.hidden = false; audio.music('cutscene');
  return play(el, { audio, onDone() { el.hidden = true; el.replaceChildren(); inCutscene = false; after?.(); mood(true); } });
}
// Music follows the action.
let current = '';
function mood(force) {
  const m = inCutscene ? 'cutscene' : s.cop ? 'cop' : s.boss ? 'boss' : s.fever > 0 ? 'fever' : ui.scene?.() === 'lab' ? 'lab' : 'street';
  if (force || m !== current) { current = m; audio.music(m); }
}

let last = 0, saveAt = 0, uiAt = 0;
function frame(t) {
  if (!running) return;
  requestAnimationFrame(frame);
  const dt = Math.min(.25, (t - last) / 1000 || 0); last = t;
  if (inCutscene) return;
  if (!ui.paused?.()) game.tick(dt);
  stage.frame(dt, t / 1000); ui.frame(dt);
  if (t > uiAt) { uiAt = t + 100; ui.update(); mood(); }
  if (t > saveAt) { saveAt = t + 10000; host.save(); }
}
let hiddenAt = 0;
function background() { if (hiddenAt) return; hiddenAt = Date.now(); running = false; host.save(); audio.pause(); }
function foreground() {
  if (!hiddenAt) return; const away = (Date.now() - hiddenAt) / 1000; hiddenAt = 0; audio.resume();
  if (game.applyOffline(away)) ui.showOffline?.();
  running = true; last = performance.now(); requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => document.hidden ? background() : foreground());
window.addEventListener('pagehide', background);
window.addEventListener('resize', () => relayout());
window.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('pointerdown', () => audio.unlock(), { capture: true });
window.StoopHost = { back: () => (inCutscene ? false : !!ui.back()), pause: background, resume: foreground, insets: relayout }; // called by the Android shell

async function boot() {
  applySettings();
  const bg = HIDEOUTS[s.hideout].id;
  await Promise.all([document.fonts?.ready, preload(['jay_idle', 'jay_sell', 'jay_blink', 'jay_hide', `bg_${bg}`, `home_${bg}`, `shelf_${bg}`, 'pot_p1', 'k1', 'k2', 'k3', 'fx_bill', 'fx_coin', 'logo'], 1)]);
  stage = createStage($('stage'), game, host); host.stage = stage;
  ui = createUI(app, game, host); host.ui = ui; stage.ui = ui;
  relayout();
  if (query.has('debug')) window.__game = { game, host, ids };
  $('boot').remove(); requestAnimationFrame(t => { last = t; saveAt = t + 10000; frame(t); });
  const start = () => { s.intro = true; host.save(); mood(true); ui.start?.(); };
  if (!s.intro && !query.has('nointro')) cutscene(playIntro, start); else start();
}
boot().catch(e => { console.error(e); const b = $('boot'); if (b) b.textContent = 'Something broke: ' + e.message; });
