// Big sprite sheet: node tools/sheet.mjs <module> out.png scale id [id...]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const [,, mod, out, k, ...ids] = process.argv; const m = Object.assign({}, ...Object.values(await import(mod)).filter(x => x && typeof x === 'object'));
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 100 } });
await p.setContent('<body style="margin:0;background:#7a4a8f;display:flex;flex-wrap:wrap;gap:8px">' + ids.map(i => `<div style="font:14px sans-serif;color:#fff">${i}<br><img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m[i].w} ${m[i].h}" width="${m[i].w * k}" height="${m[i].h * k}">${m[i].svg}</svg>`)}"></div>`).join('')); await p.waitForTimeout(400); await p.screenshot({ path: out, fullPage: true }); await b.close();
