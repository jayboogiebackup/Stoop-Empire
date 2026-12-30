import fs from 'node:fs'; const O=process.argv[2], [w,h]=process.argv[3].split('x').map(Number); process.argv.push('--web');
const { launch } = await import('./playtest.mjs'); const { makeSave } = await import('./menu-shots.mjs');
const go = async (k, tab, setup, name, wait=700) => { const {b,p,errors}=await launch({save:makeSave(k),w,h}); await p.waitForFunction(()=>window.__game&&!document.getElementById('boot'),null,{timeout:30000}); await p.waitForTimeout(600); await p.evaluate(t=>window.__game.host.ui.openTab(...t),[].concat(tab)); await p.evaluate(setup); await p.waitForTimeout(wait); await p.screenshot({path:`${O}/x-${name}.png`}); if(errors.length)console.log(name,errors.join('|')); await b.close(); };
await Promise.all([
 go('mid','grow',`(()=>{const s=__game.game.s;s.crew.fill(0);s.crew[0]=1;s.jay=1;s.stats.taps=0;s.pots.forEach((p,i)=>{if(p.lv)s.stock[i]=__game.game.stashCap(i)})})()`,'full',2500),
 go('mid','market',`(()=>{const s=__game.game.s;s.market[1].until=s.clock+60;s.market[1].base=3;s.market[1].m=3.1;s.news={i:1,up:true,at:s.clock,text:'Wellness influencer calls Bodega Haze "basically a salad".'}})()`,'news',2600),
 go('ups','grow',`(()=>{const s=__game.game.s;s.pots[1].lv=0;s.cash=900})()`,'seeds'),
 go('late',['empire','home'],`(()=>{const s=__game.game.s;s.hideout=8;s.stats.bestHideout=8})()`,'top'),
 go('late',['empire','home'],`(()=>{const s=__game.game.s;s.block=s.stats.bestBlock=72;s.cash=1e20})()`,'canmove'),
 go('mid','grow',`__game.host.ui.plants?.pick?.(0)||__game.host.ui.pickHotbar(0)`,'swap')]);
