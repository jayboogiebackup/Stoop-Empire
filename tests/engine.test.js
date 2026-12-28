const test = require('node:test')
const assert = require('node:assert/strict')
const {create} = require('../web/engine')
function fixture() {
  let time = 100
  const storage = {setItem(k,v){this[k]=v},getItem(k){return this[k]}}
  const load = () => create(() => time, storage)
  const game = load()
  const wait = ms => {time += ms;return game.tick()}
  return {game,wait,load,storage,elapsed:()=>time-100,advance: ms=>{time += ms}}
}
test('combo steps, expires, and upgrades spend only cash', () => {
  const {game:g,wait} = fixture()
  assert.equal(g.buy('pitch'),false)
  for(let i=0;i<10;i++) assert.equal(g.tap(),2)
  assert.equal(g.buy('pitch'),true)
  assert.equal(g.view().cash,0)
  assert.equal(g.view().earned,20)
  assert.equal(g.tap(),8)
  for(let i=0;i<100;i++) g.tap()
  assert.equal(g.view().combo,5)
  assert.equal(g.buy('bag'),false)
  wait(1400)
  assert.equal(g.tap(),4)
  assert.equal(g.view().combo,1)
})
test('idle accrual caps at eight hours without double credit on resume', () => {
  const {game:g,wait,load} = fixture()
  while (!g.buy('runner')) g.tap()
  const initial = g.view().cash
  wait(500)
  assert.equal(g.view().cash,initial+.5)
  g.save()
  const {game:a,load:fresh,advance} = fixture()
  while(!a.buy('runner')) a.tap()
  advance(86400000)
  const b = fresh()
  assert.equal(b.offline,28800)
  assert.equal(b.view().cash,a.view().cash+28800)
  assert.equal(fresh().offline,0)
  assert.equal(wait(60000),60)
  assert.equal(load().view().cash,g.view().cash)
})
test('a lost battle can be retried with bodyguards; timed counters work', () => {
  const {game:g,wait} = fixture()
  assert.equal(g.startFight(),false)
  while (!g.view().ready) g.tap()
  assert.ok(g.startFight())
  assert.equal(g.buy('guard'),false)
  assert.equal(g.tap(),0)
  wait(10000)
  assert.equal(g.view().result,'loss')
  g.clearResult()
  assert.ok(g.buy('guard'))
  assert.ok(g.startFight())
  assert.equal(g.view().fight.maxHp,124)
  assert.ok(g.hit())
  assert.equal(g.hit(),false)
  assert.equal(g.block(),false)
  wait(1300)
  assert.ok(g.block())
  assert.equal(g.hit(),false)
  wait(500)
  assert.equal(g.view().fight.hp,124)
  assert.equal(g.view().fight.enemy,45)
})
test('play a full campaign, win all districts, persist a new dynasty', () => {
  const {game:g,wait,load,elapsed} = fixture()
  assert.equal(g.prestige(),false)
  for(let rank=0;rank<g.ranks.length-1;rank++) {
    let taps = 0
    while(!g.view().ready) {
      wait(200)
      g.tap()
      if (++taps > 4000) assert.fail('rank too slow: '+rank)
      const items = g.view().items
      const best = items.filter(it=>it.canBuy && it.id!=='guard').sort((a,b)=>
        parseFloat(b.desc.slice(2))*(b.desc.endsWith('tap')?25:1)/b.cost -
        parseFloat(a.desc.slice(2))*(a.desc.endsWith('tap')?25:1)/a.cost)[0]
      if(best && best.cost < g.view().goal*.15) g.buy(best.id)
    }
    while(g.buy('guard')) {}
    assert.ok(g.startFight())
    for(let i=0;i<200 && g.view().fight;i++) {
      if(g.view().fight.windup >= .7) g.block()
      else g.hit()
      wait(200)
    }
    assert.equal(g.view().result,'win')
    assert.equal(load().view().rank,rank+1)
    g.clearResult()
  }
  assert.ok(elapsed() > 12*60000 && elapsed() < 17*60000)
  // At a sustained five taps per second, idle still contributes over 25%.
  assert.ok(g.view().idle > g.view().tap * 5 * 5 / 3)
  assert.equal(g.view().title,'Kingpin')
  assert.equal(g.startFight(),false)
  assert.ok(g.prestige())
  const next = load()
  assert.equal(next.view().prestige,1)
  assert.equal(next.view().earned,0)
  assert.equal(next.tap(),4)
})
test('backwards clock and damaged local storage leave gameplay usable', () => {
  const {game,load,storage,advance} = fixture()
  game.tap()
  game.save()
  advance(-50)
  const restored = load()
  assert.equal(restored.offline,0)
  assert.equal(restored.view().cash,2)
  restored.tap()
  advance(1400)
  restored.tick()
  assert.equal(restored.view().streak,0)
  storage.getItem=()=>'{'
  assert.equal(load().view().cash,0)
  storage.setItem=()=>{throw new Error('quota')}
  assert.equal(load().save(),false)
})
