import { register, setPixelScale, preload, ids } from './sprites.js';
import { HEROES } from './art/heroes.js';
import { CUSTOMER_ART } from './art/customers.js';
import { RIVALS_ART } from './art/rivals.js';
import { PLACES } from './art/places.js';
import { PLANTS } from './art/plants.js';
import { ICONS } from './art/icons.js';
import { CUTSCENE_ART } from './art/cutscene_art.js';
import { HOMES_ART } from './art/homes.js';
import { RASTER } from './art/raster.js';
import { JAY } from './art/jay.js';
import { HIDEOUTS } from './data.js';
import { createGame } from './engine.js';
import { computeLayout } from './layout.js';
import { native } from './native.js';
import { audio } from './audio.js';
import { playIntro, playSkipTown } from './cutscene.js';
import { playStory, hasScene } from './story/index.js';
import { createStage } from './stage.js';
import { createUI } from './ui.js';

const $ = id => document.getElementById(id);
const app = $('app'), query = new URLSearchParams(location.search);
register(HEROES, CUSTOMER_ART, RIVALS_ART, PLACES, PLANTS, ICONS, CUTSCENE_ART, HOMES_ART, RASTER, JAY);
setPixelScale(Math.min(2, window.devicePixelRatio || 1));

const game = createGame({ save: native.load() }), s = game.s;
let stage, ui, panel = 'mid', running = true, inCutscene = false, resetting = false;

function relayout() {
  const box = app.getBoundingClientRect(), insets = native.insets();
  document.documentElement.style.setProperty('--sat', insets.top + 'px'); document.documentElement.style.setProperty('--sab', insets.bottom + 'px');
  const l = computeLayout(Math.round(box.width), Math.round(box.height), insets, panel, host.shape()); shapeNow = JSON.stringify(l.shape && host.shape());
  stage.resize(l); ui.resize(l);
}
// A short list gets a short panel; from five rows on the panel has its full height.
function listRows() {
  const own = s.pots.filter(p => p.lv).length, grow = own + (game.has('seeds') && own < game.potSlots() ? 1 : 0) + (game.helperOffer() ? 1 : 0), crew = 1 + s.crew.filter((n, i) => game.crewVisible(i)).length, n = Math.max(2, grow, crew);
  return n >= 5 || game.has('home') ? 0 : n;
}
let shapeNow = '';
function reshape() { const k = JSON.stringify(host.shape()); if (k !== shapeNow) relayout(); }
const host = {
  audio, native,
  // Which parts of the screen exist yet: a new game is only a street and a tin can.
  shape: () => ({ panel: game.has('grow'), nav: game.has('jay'), slots: game.has('seeds') ? 2 : 1, rows: listRows() }),
  setPanel(mode) { panel = mode; relayout(); }, // 'down' (grow room) | 'mid' | 'up'
  setExpanded(on) { host.setPanel(on ? 'up' : 'mid'); },
  get panel() { return panel; },
  save: () => { if (!resetting) native.save(game.serialize()); },
  reset() { resetting = true; native.wipe(); location.reload(); },
  importSave(text) { try { const o = JSON.parse(text); if (o.v !== 3) return false; resetting = true; o.time = Date.now(); native.save(JSON.stringify(o)); location.reload(); return true; } catch { return false; } },
  relayout,
  replayIntro: () => cutscene(playIntro),
  playStory: id => new Promise(done => { if (inCutscene || !hasScene(id)) return done(false); cutscene((el, o) => playStory(id, el, o), () => done(true)); }),
  skipTown: () => new Promise(done => { cutscene(playSkipTown, () => { const n = game.prestige(); host.save(); done(n); }); })
};
function applySettings() { audio.setSound(s.settings.sound); audio.setMusic(s.settings.music); native.setHaptics(s.settings.haptics); }
host.applySettings = applySettings;

function cutscene(play, after) {
  game.coolLamps(); inCutscene = true; const el = $('cutscene'); el.hidden = false; audio.music('cutscene');
  return play(el, { audio, onDone() { el.hidden = true; el.replaceChildren(); inCutscene = false; after?.(); mood(true); } });
}
// Music follows the action.
let current = '';
function mood(force) {
  const m = inCutscene ? 'cutscene' : s.cop ? 'cop' : s.boss ? 'boss' : s.fever > 0 ? 'fever' : ui.scene?.() === 'lab' ? 'lab' : 'street';
  if (force || m !== current) { current = m; audio.music(m); }
}

// Story: the engine names the next scene, we wait for a calm moment (nothing open, no finger down, no boss or cop) and play it once.
let calmSince = 0, fingerDown = false;
for (const [type, on] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) window.addEventListener(type, () => { fingerDown = on; if (!on) calmSince = performance.now(); }, { capture: true, passive: true });
function storyTick(t) {
  const id = game.storyReady(); if (!id || inCutscene) return;
  if (ui.busy?.() || ui.modalOpen?.() || s.boss || s.cop) { calmSince = t; return; }
  if (fingerDown || t - calmSince < 450) { if (t - (storyTick.since ??= t) < 6000) return; } // someone tapping non-stop still gets the scene after 6 s
  storyTick.since = undefined;
  if (!hasScene(id)) return game.storySeen(id);
  cutscene((el, o) => playStory(id, el, o), () => { game.storySeen(id); host.save(); ui.storyDone?.(id); });
}

let last = 0, saveAt = 0, uiAt = 0;
function frame(t) {
  if (!running) return;
  requestAnimationFrame(frame);
  const dt = Math.min(.25, (t - last) / 1000 || 0); last = t;
  if (inCutscene) return;
  // A lamp may only overheat while the player can see and reach it: small cards freeze it, anything bigger switches it off.
  game.hold = !!ui.busy?.(); if (ui.modalOpen?.() || panel === 'up') game.coolLamps();
  if (!ui.paused?.()) game.tick(dt);
  if (!ui.covered?.()) stage.frame(dt, t / 1000); ui.frame(dt); // the map hides the street completely
  if (t > uiAt) { uiAt = t + 100; ui.update(); mood(); storyTick(t); }
  if (t > saveAt) { saveAt = t + 10000; host.save(); }
}
let hiddenAt = 0;
function background() { if (hiddenAt) return; hiddenAt = Date.now(); running = false; game.coolLamps(); host.save(); audio.pause(); }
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
  await Promise.all([document.fonts?.ready, preload(['jay_idle', 'jay_sell', 'jay_blink', 'jay_hide', `bg_${bg}`, `home_${bg}`, `shelf_${bg}`, 'pot_p1', 'k1', 'k2', 'k3', 'fx_bill', 'fx_coin', 'logo'], 1, k => window.bootProgress?.(.6 + k * .35))]);
  stage = createStage($('stage'), game, host); host.stage = stage;
  ui = createUI(app, game, host); host.ui = ui; stage.ui = ui;
  relayout(); game.on('feature', reshape); game.on('buy', reshape);
  if (query.has('debug')) window.__game = { game, host, ids };
  window.bootProgress?.(1); $('boot').remove(); requestAnimationFrame(t => { last = t; saveAt = t + 10000; frame(t); });
  const start = () => { s.intro = true; host.save(); mood(true); ui.start?.(); };
  if (!s.intro && !query.has('nointro')) cutscene(playIntro, start); else start();
}
boot().catch(e => { console.error(e); const b = $('boot'); if (b) (b.querySelector('p') || b).textContent = 'Something broke: ' + e.message; });
