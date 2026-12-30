// Android bridge (window.StoopNative) with browser fallbacks.
const N = typeof window !== 'undefined' ? window.StoopNative : null;
const KEY = 'stoop-empire-3';
let haptics = true;
const PATTERN = { tick: 8, light: 14, medium: 26, heavy: 45, success: [18, 40, 30], fail: [60, 40, 60] };
export const native = {
  isApp: !!N,
  setHaptics(on) { haptics = on; },
  haptic(kind = 'tick') { // tick | light | medium | heavy | success | fail
    if (!haptics) return;
    try { if (N) N.haptic(kind); else navigator.vibrate?.(PATTERN[kind] || 8); } catch { /* unsupported */ }
  },
  // The native copy survives WebView storage flush delays; localStorage is the fallback.
  save(json) { try { localStorage.setItem(KEY, json); } catch { /* full or blocked */ } try { N?.save(json); } catch { /* ignore */ } },
  load() {
    const out = [];
    try { const a = N?.load(); if (a) out.push(a); } catch { /* ignore */ }
    try { const b = localStorage.getItem(KEY); if (b) out.push(b); } catch { /* ignore */ }
    let best = null, at = -1;
    for (const x of out) try { const t = JSON.parse(x).time; if (t > at) { at = t; best = x; } } catch { /* damaged copy */ }
    return best;
  },
  wipe() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } try { N?.save(''); } catch { /* ignore */ } },
  insets() { try { if (N) { const [t, b] = N.insets().split(',').map(Number); return { top: t || 0, bottom: b || 0 }; } } catch { /* ignore */ } return { top: 0, bottom: 0 }; },
  exit() { try { N?.exit(); } catch { /* ignore */ } }
};
