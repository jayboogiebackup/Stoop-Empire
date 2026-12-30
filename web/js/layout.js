// Single source of truth for screen regions (CSS px). Both the canvas stage and the DOM UI use it.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// panel: 'mid' = normal list, 'up' = tall list, 'down' = swiped away, revealing the grow room under the hotbar.
export function computeLayout(w, h, insets = { top: 0, bottom: 0 }, panel = 'mid') {
  if (typeof panel === 'boolean') panel = panel ? 'up' : 'mid';
  const navH = (h < 620 ? 52 : 60) + insets.bottom, rest = h - navH, peekH = 46;
  const potsH = Math.round(clamp(rest * .17, 88, 150));
  const base = Math.round(clamp(rest * .335, 160, 420));
  const stageH = rest - base;                                 // bottom of the hotbar; never moves
  const panelH = panel === 'up' ? Math.round(rest - insets.top - clamp(rest * .3, 150, 260)) : panel === 'down' ? peekH : base;
  return { w, h, insets, panel, expanded: panel === 'up', navH, panelTop: rest - panelH, panelH, basePanelH: base, peekH,
    canvasH: rest, stageH, potsTop: stageH - potsH, potsH, streetH: stageH - potsH, roomTop: stageH, roomH: base - peekH };
}
