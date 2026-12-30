// Single source of truth for screen regions (CSS px). Both the canvas stage and the DOM UI use it.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// panel: 'mid' = normal list, 'up' = tall list, 'down' = swiped away, revealing the grow room under the hotbar.
// shape: which parts of the screen exist yet. A new game has no panel and no nav: the street and one plant get everything.
// slots: how many plants the hotbar shows. rows: a short early list gets a short panel, so the street keeps the space.
export function computeLayout(w, h, insets = { top: 0, bottom: 0 }, panel = 'mid', shape) {
  if (typeof panel === 'boolean') panel = panel ? 'up' : 'mid';
  const has = { panel: true, nav: true, slots: 2, ...shape }; if (!has.nav) panel = 'mid';
  const navH = has.nav ? (h < 620 ? 46 : 50) + insets.bottom : 0, rest = h - navH, peekH = has.panel ? 46 : 0;
  const potsH = has.panel ? Math.round(clamp(rest * .17, 88, 150)) : Math.round(clamp(rest * .27, 140, 250)) + insets.bottom;
  const base = !has.panel ? 0 : !has.nav ? 86 + insets.bottom : Math.min(Math.round(clamp(rest * .335, 160, 420)), has.rows ? 62 + has.rows * (h < 620 ? 50 : 57) : 999);
  const stageH = rest - base;                                 // bottom of the hotbar; never moves
  // 'up' leaves room for the HUD and a smaller hotbar
  const panelH = !has.panel ? 0 : panel === 'up' ? Math.round(rest - insets.top - Math.max(clamp(rest * .3, 150, 260), 92 + potsH * .8)) : panel === 'down' ? peekH : base;
  return { w, h, insets, panel, shape: has, slots: has.slots, expanded: panel === 'up', navH, panelTop: rest - panelH, panelH, basePanelH: base, peekH,
    canvasH: rest, stageH, potsTop: stageH - potsH, potsH, streetH: stageH - potsH, roomTop: stageH, roomH: base - peekH };
}
