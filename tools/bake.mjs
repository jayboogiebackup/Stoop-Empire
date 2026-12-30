// Writes a calibrate.mjs state file into the tuning table of web/js/engine.js. node tools/bake.mjs state.json
import fs from 'node:fs';
const c = JSON.parse(fs.readFileSync(process.argv[2])), r = x => +x.toPrecision(3), file = new URL('../web/js/engine.js', import.meta.url);
const s = fs.readFileSync(file, 'utf8'), out = s.replace(/demand: \[.*?\], bossNeed: \[.*?\], demandIn: ([\d.]+), demandIn0: [\d.]+/, (_, k) => `demand: [${c.demand.slice(0, c.boss.length).map(r).join(', ')}], bossNeed: [${c.boss.map(r).join(', ')}], demandIn: ${k}, demandIn0: ${r(c.in0)}`);
if (out === s) console.log('nothing changed'); else { fs.writeFileSync(file, out); console.log('baked', c.boss.length, 'stretches'); }
