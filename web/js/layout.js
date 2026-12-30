// Single source of truth for screen regions (CSS px). Both the canvas stage and the DOM UI use it.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function computeLayout(w, h, insets = { top: 0, bottom: 0 }, expanded = false) {
  const navH = (h < 620 ? 52 : 60) + insets.bottom, rest = h - navH;
  const potsH = Math.round(clamp(rest * .15, 84, 136));
  const base = Math.round(clamp(rest * .35, 166, 420));
  const panelH = expanded ? Math.round(rest - insets.top - clamp(rest * .3, 150, 260)) : base;
  const panelTop = rest - panelH, stageH = rest - base;      // the canvas never changes size when the panel expands
  return { w, h, insets, expanded, navH, panelTop, panelH, basePanelH: base, stageH, potsTop: stageH - potsH, potsH, streetH: stageH - potsH };
}
