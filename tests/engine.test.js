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
function batch(game,wait) {
  for(let i=0;i<16;i++) {
    const v=game.view()
    if(v.stage==='grow') wait(v.seconds*1000)
    else if(!game.work(v.stage)) return false
    if(game.view().batches>v.batches) return true
  }
  return false
}
test('campaign from an empty pocket to Kingpin and a new dynasty', () => {
  const {game:g,wait,elapsed,load}=fixture()
  assert.equal(g.prestige(),false)
  for(let rank=0;rank<8;rank++) {
    const start=elapsed()
    while(!g.view().ready) {
      if(elapsed()-start>3600000) assert.fail('rank too slow: '+rank)
      const v=g.view()
      const upgrade=v.items.filter(i=>i.canBuy && i.id!=='guard' && (i.id==='pitch'||i.level<18))
        .sort((a,b)=>a.cost-b.cost)[0]
      if(upgrade) {
        g.buy(upgrade.id)
        wait(350)
      } else if(v.stock) {
        g.tap()
        wait(200)
      } else {
        g.work(v.stage)
        wait(550)
      }
    }
    while(g.buy('guard')) {}
    assert.ok(g.startFight())
    for(let i=0;i<300 && g.view().fight;i++) {
      if(g.view().fight.windup>=.7) g.block()
      else g.hit()
      wait(200)
    }
    assert.equal(g.view().result,'win')
    assert.equal(load().view().rank,rank+1)
    if(rank===3) {
      assert.equal(g.view().stage,'orbit')
      assert.equal(g.view().stock,0)
    }
    g.clearResult()
  }
  assert.ok(elapsed()>25*60000 && elapsed()<40*60000)
  assert.equal(g.view().title,'Kingpin')
  assert.equal(g.startFight(),false)
  assert.ok(g.prestige())
  const next=load()
  assert.equal(next.view().prestige,1)
  assert.equal(next.view().earned,0)
  assert.equal(next.view().tap,4)
})

test('a sale requires a packed unit and each step must occur in order', () => {
  const {game:g,wait,load}=fixture()
  assert.equal(g.tap(),0)
  assert.equal(g.work('pack'),false)
  assert.ok(g.work('plant'))
  assert.equal(g.view().seconds,12)
  assert.ok(g.work('grow'))
  assert.ok(g.work('grow'))
  assert.equal(g.work('grow'),false)
  wait(7999)
  assert.equal(g.view().stage,'grow')
  wait(1)
  assert.equal(g.view().stage,'cut')
  for(const [stage,count] of [['cut',3],['trim',4],['pack',4]]) {
    for(let i=0;i<count;i++) {
      assert.equal(g.tap(),0)
      assert.ok(g.work(stage))
      assert.equal(g.view().stage,load().view().stage)
    }
  }
  assert.equal(g.view().stock,20)
  for(let i=0;i<20;i++) assert.equal(g.tap(),i<10?2:4)
  assert.equal(g.tap(),0)
  assert.equal(g.view().earned,60)
  assert.ok(g.buy('pitch'))
  assert.equal(g.buy('grower'),false)
  assert.equal(g.view().cash,35)
  assert.ok(g.work('plant'))
  assert.equal(g.view().seconds,30)
  wait(1400)
  assert.equal(g.view().combo,1)
})
test('backpack overflow preserves the unfinished batch and recovers after sales', () => {
  const {game:g,wait}=fixture()
  for(let i=0;i<3;i++) assert.ok(batch(g,wait))
  assert.equal(g.view().stock,60)
  assert.equal(batch(g,wait),false)
  assert.equal(g.view().progress,3)
  for(let i=0;i<20;i++) g.tap()
  assert.ok(g.work('pack'))
  assert.equal(g.view().stock,60)
})
function legacy(rank=2, extra={}) {
  const f=fixture()
  f.storage['stoop-empire-v1']=JSON.stringify({
    rank,earned:2000000,cash:1000000,taps:400,time:100,prestige:0,
    levels:{pitch:2,bag:1,runner:1,club:2,fleet:3,guard:2},...extra
  })
  return {...f,game:f.load()}
}
test('migration keeps cash and transfers club and motorcade upgrades once', () => {
  const {game:g,load,storage}=legacy()
  assert.equal(g.view().cash,1000000)
  assert.equal(g.view().rank,3)
  assert.equal(g.view().items.find(i=>i.id==='grower').level,2)
  assert.equal(g.view().items.find(i=>i.id==='packer').level,3)
  assert.ok(g.buy('pitch'))
  assert.equal(load().view().cash,g.view().cash)
  assert.equal(legacy(6).game.view().title,'Kingpin')
  storage['stoop-empire-v2']='{'
  assert.equal(load().view().cash,0)
})
test('passive crew requires a first batch, respects 8h cap and never double credits', () => {
  const {game:g,advance,load}=legacy(3)
  advance(100000)
  assert.equal(g.tick(),0)
  assert.equal(g.view().stage,'orbit')
  for(const stage of ['orbit','pulse','frost','pack']) {
    assert.equal(g.view().stage,stage)
    while(g.view().stage===stage) g.work(stage)
  }
  const before=g.view().cash
  advance(86400000)
  const resume=load()
  const eightHours=8*3600/8*resume.view().tap
  assert.equal(resume.offline,eightHours)
  assert.equal(resume.view().cash,before+eightHours)
  assert.equal(load().offline,0)
  assert.ok(resume.view().batches>1)
  assert.ok(resume.view().stock<=resume.view().capacity)
})
test('unattended rivals win, then a counter blocks damage on rematch', () => {
  const {game:g,wait}=fixture()
  while(!g.view().ready) {
    if (!g.view().stock) batch(g,wait)
    g.tap()
  }
  assert.ok(g.startFight())
  assert.equal(g.tap(),0)
  assert.equal(g.work('plant'),false)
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
test('surplus earnings cannot bypass the first batch of the new tier', () => {
  const {game:g,advance}=legacy(3,{earned:80000000})
  advance(3600000)
  g.tick()
  assert.equal(g.view().ready,false)
  assert.equal(g.startFight(),false)
  assert.ok(batch(g,()=>{}))
  assert.ok(g.startFight())
})
test('promotion buys back leftover units at the old sale price', () => {
  const {game:g,advance}=legacy(2,{
    levels:{pitch:0,bag:0,guard:99,club:0,fleet:0,runner:0}
  })
  assert.ok(batch(g,ms=>{advance(ms);g.tick()}))
  const before=g.view()
  assert.ok(g.startFight())
  while(g.view().fight) {
    g.hit()
    advance(150)
  }
  assert.equal(g.view().cash,before.cash+before.stock*before.tap)
  assert.equal(g.view().stage,'orbit')
  assert.equal(g.view().stock,0)
})
