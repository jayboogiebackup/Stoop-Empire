// Contact sheet: node tools/preview.mjs web/js/art/foo.js out.png [cellPx=220] [filterRegex] [bg=#7a4a8f]
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const [file, out, cell = 220, filter = '.', bg = '#7a4a8f'] = process.argv.slice(2);
const mod = await import(pathToFileURL(path.resolve(file)));
const all = Object.assign({}, ...Object.values(mod).filter(v => v && typeof v === 'object'));
const list = Object.entries(all).filter(([id, s]) => s && s.svg && new RegExp(filter).test(id));
const uri = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.w} ${s.h}" width="${s.w}" height="${s.h}">${s.svg}</svg>`);
const html = `<body style="margin:0;background:${bg};display:flex;flex-wrap:wrap;gap:8px;padding:8px;font:12px sans-serif;color:#fff">` +
  list.map(([id, s]) => `<div style="width:${cell}px;text-align:center"><img data-id="${id}" src="${uri(s)}" style="width:${cell}px;height:${cell}px;object-fit:contain;outline:1px dashed #fff3"><br>${id} ${s.w}×${s.h}</div>`).join('');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
await p.setContent(html); await p.waitForTimeout(300);
const bad = await p.evaluate(() => [...document.images].filter(i => !i.naturalWidth).map(i => i.dataset.id));
await p.screenshot({ path: out, fullPage: true }); await b.close();
console.log(`${list.length} sprites -> ${out}`); if (bad.length) { console.error('BROKEN SVG:', bad.join(', ')); process.exit(1); }
