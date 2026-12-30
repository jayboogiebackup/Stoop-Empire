// Renders the adaptive launcher icon from the in-game Jay head. node tools/icon.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const { HEROES } = await import('../web/js/art/heroes.js');
const s = HEROES.jay_head, S = 432;
const head = `<svg xmlns="http://www.w3.org/2000/svg" x="96" y="90" width="248" height="248" viewBox="0 0 ${s.w} ${s.h}">${s.svg}</svg>`;
const rays = Array.from({ length: 12 }, (_, i) => `<path d="M216 216 L${216 + 420 * Math.cos(i * Math.PI / 6)} ${216 + 420 * Math.sin(i * Math.PI / 6)} L${216 + 420 * Math.cos((i + .5) * Math.PI / 6)} ${216 + 420 * Math.sin((i + .5) * Math.PI / 6)}Z" fill="#ffd34d" opacity=".55"/>`).join('');
const bg = `<rect width="432" height="432" fill="#ff8a2b"/>${rays}<circle cx="216" cy="216" r="118" fill="#7b2fb5" stroke="#1d1030" stroke-width="9"/>`;
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: S, height: S } });
const shot = async (inner, file) => { await p.setContent(`<body style="margin:0;background:transparent"><svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${inner}</svg>`); await p.waitForTimeout(100); await p.screenshot({ path: file, omitBackground: true }); };
fs.mkdirSync('android/res/mipmap-xxxhdpi', { recursive: true }); fs.mkdirSync('android/res/mipmap-anydpi-v26', { recursive: true });
await shot(head, 'android/res/mipmap-xxxhdpi/launcher_fg.png'); await shot(bg, 'android/res/mipmap-xxxhdpi/launcher_bg.png');
if (process.argv[2]) await shot(`<clipPath id="c"><circle cx="216" cy="216" r="144"/></clipPath><g clip-path="url(#c)">${bg}${head}</g>`, process.argv[2]);
fs.writeFileSync('android/res/mipmap-anydpi-v26/launcher.xml', `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@mipmap/launcher_bg" />\n    <foreground android:drawable="@mipmap/launcher_fg" />\n</adaptive-icon>\n`);
await b.close();
