"use strict";
// Browser singleton. Node tests can create independent games with their own clock and storage.
(function (root, create) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = create()
    module.exports.create = create
  } else {
    let storage
    try { storage = root.localStorage } catch (_) { /* Private browsing */ }
    root.Game = create(Date.now, storage)
  }
})(typeof window === 'undefined' ? null : window, function create(now = Date.now, storage) {
  const ranks = [
    ['Thug', 'Ash Street', 500, 'Knuckles',
      'Jay’s 21, broke, and sleeping on his aunt’s couch. His pockets are empty. His first crop could cover the rent.'],
    ['Corner Boy', 'Park Row', 24000, 'Red Vic',
      'Rent is covered. Mo calls with news of two friends looking for work. Red Vic wants everyone off Park Row.'],
    ['Plug', 'The Narrows', 260000, 'Saint',
      'Jay can finally hire runners. Saint still calls the shots in the Narrows.'],
    ['Boss', 'Neon Mile', 1500000, 'Big Mona',
      'Mona owns the Mile. Take her down to cash out the last weed bags and unlock the Coke circuit.'],
    ['Thug', 'West Docks', 6000000, 'Duke',
      'New turf. New rules. Jay trades his old stock for cash. Finish the first arcade batch to show the crew the ropes.'],
    ['Corner Boy', 'Iron Hill', 20000000, 'Grit',
      'Jay’s crew has a new home. Grit sends a dozen black roses to the door.'],
    ['Plug', 'Highbridge', 60000000, 'The Judge',
      'Jay buys his aunt a house. She sends back the keys. The Judge is waiting at the empty place.'],
    ['Boss', 'Crown Square', 150000000, 'Crown',
      'One seat left at the table. Crown offers Mo a fortune to turn on Jay. Mo hands Jay the invitation.'],
    ['Kingpin', 'The Heights', 0, '',
      'The city answers to Jay. Back on Ash Street, his aunt still calls him Junior. Stay on top or start a new dynasty.']
  ].map(([title,district,goal,boss,story],i) => ({title,district,goal,boss,story,
    product:i<4?'Weed bags':'Coke bags', tier:i<4?1:2}))

  const upgrades = [
    // key, name, base price, price growth, unlock rank
    ['pitch', 'Fast Talk', 25, 1.55, 0],
    ['bag', 'Backpack', 45, 1.55, 0],
    ['guard', 'Bodyguard', 120, 1.6, 0],
    ['grower', 'Grower', 250, 1.55, 1],
    ['packer', 'Packer', 300, 1.55, 1],
    ['runner', 'Runner', 600, 1.55, 2]
  ]
  const stages = {1:['plant','grow','cut','trim','pack'],2:['orbit','pulse','frost','pack']}
  const gestures = {plant:1,grow:1,cut:3,trim:4,pack:4,orbit:3,pulse:4,frost:3}
  const KEY = 'stoop-empire-v2'
  const offlineLimit = 8 * 3600000
  const streakDuration = 1400
  const freshTier = tier => ({
    stock:0,stage:stages[tier][0],progress:0,batches:0,
    age:0,bonus:0,workCredit:0,saleCredit:0,remainder:0
  })
  const initial = prestige => ({
    cash:0, earned:0, rank:0, taps:0, prestige, time:now(),
    levels:{pitch:0,runner:0,bag:0,guard:0,grower:0,packer:0},
    ...freshTier(1)
  })
  let state = initial(0), migrated = false
  const natural = n => Number.isInteger(n) && n >= 0
  const capacity = () => 60 + 24 * state.levels.bag
  const batchSize = () => 20 + 8 * state.levels.bag
  const full = () => state.stock + batchSize() > capacity()
  const tier = () => ranks[state.rank].tier
  try {
    const raw = storage.getItem(KEY)
    const data = JSON.parse(raw || storage.getItem('stoop-empire-v1'))
    if (data && natural(data.rank) && ranks[data.rank] &&
        [data.time,data.cash,data.earned].every(n=>Number.isFinite(n) && n>=0) &&
        natural(data.taps) && natural(data.prestige) && data.prestige<=900) {
      if (!raw && data.rank<=6) {
        // Keep each old territory, granting full completion for an existing Kingpin.
        data.rank = [1,2,3,4,5,6,8][data.rank]
        Object.assign(data,freshTier(ranks[data.rank].tier))
        data.levels.grower = data.levels.club
        data.levels.packer = data.levels.fleet
        delete data.levels.club
        delete data.levels.fleet
        migrated = true
      }
      if (upgrades.every(([id])=>natural(data.levels[id]) && data.levels[id]<=999) &&
          stages[ranks[data.rank].tier].includes(data.stage) &&
          ['stock','progress','age','bonus','workCredit','saleCredit','batches','remainder'].every(k=>natural(data[k])) &&
          data.remainder<250 && data.progress<gestures[data.stage] &&
          data.stock<=60+24*data.levels.bag && data.age<=30000 && data.bonus<=22000) {
        state = {...data,time:Math.min(now(),data.time)}
      }
    }
  } catch (_) { /* A missing or damaged save starts a fresh run. */ }

  let fight = null, result = '', streak = 0, lastTap = -Infinity, savedAt = state.time
  const boost = () => 2 ** (state.rank + state.prestige)
  const unit = () => boost() * (1 + state.levels.pitch) * 2
  const combo = () => 1 + Math.min(4, Math.floor(streak / 10))
  const tapValue = () => unit() * combo()
  const idle = () => state.stock ? unit() * state.levels.runner / 8 : 0
  const ready = () => state.batches > 0 && !!ranks[state.rank].goal && state.earned >= ranks[state.rank].goal && !fight && !result
  const price = ([id,,base,growth]) => Math.ceil(base * growth ** state.levels[id])
  const canBuy = item => !fight && state.rank >= item[4] && state.cash >= price(item)
  function credit(amount) {
    state.cash += amount
    state.earned += amount
  }
  function persist() {
    savedAt = state.time
    try {
      storage.setItem(KEY, JSON.stringify(state))
      return true
    } catch (_) { return false }
  }

  function finish(win) {
    fight = null
    result = win ? 'win' : 'loss'
    if (win) {
      if (state.rank===3) {
        credit(state.stock*unit())
        Object.assign(state,freshTier(2))
      }
      state.rank++
    }
    persist()
  }
  const duration = () => state.batches ? 30000 : 12000
  const canTend = () => state.stage==='grow' && state.bonus < duration()-8000
  function advanceStage() {
    const sequence = stages[tier()]
    if (state.stage==='pack') {
      state.stock += batchSize()
      state.batches++
    }
    state.stage = sequence[(sequence.indexOf(state.stage)+1)%sequence.length]
    state.progress = state.age = state.bonus = state.workCredit = 0
  }
  function gesture() {
    if (state.stage==='grow') {
      if (!canTend()) return false
      state.bonus = Math.min(duration()-8000,state.bonus+3000)
      if (state.age + state.bonus >= duration()) advanceStage()
    } else {
      const count = gestures[state.stage]
      if (state.stage==='pack' && full() && state.progress===count-1) return false
      if (++state.progress===count) advanceStage()
    }
    return true
  }
  function work(stage) {
    tick()
    if (fight || stage!==state.stage || !gesture()) return false
    persist()
    return true
  }
  // Advance a fixed 250ms clock, including while the app was closed. Crew members
  // perform the same actions as the player and spend real units from the backpack.
  function simulate(elapsed) {
    state.remainder += elapsed
    const steps = Math.floor(state.remainder/250)
    state.remainder %= 250
    const {runner,grower,packer} = state.levels
    const before = state.cash
    for(let i=0;i<steps;i++) {
      if (state.stage==='grow' && (state.age+=250)+state.bonus >= duration()) advanceStage()
      if (!state.batches) {
        if (state.stage!=='grow') break
        continue
      }
      if (runner && state.stock) {
        state.saleCredit += runner
        const sold = Math.min(state.stock, Math.floor(state.saleCredit/32))
        state.saleCredit %= 32
        state.stock -= sold
        if (sold) credit(sold*unit())
      }
      const early = ['plant','grow','orbit','pulse'].includes(state.stage)
      const speed = early ? grower : packer
      const cost = early ? 16 : 12
      if (speed && !(full() && state.progress===0 && ['plant','orbit'].includes(state.stage))) {
        state.workCredit += speed
        while (state.workCredit>=cost) {
          state.workCredit -= cost
          if (!gesture()) {state.workCredit=0;break}
        }
      }
    }
    return state.cash-before
  }
  function advanceFight(t) {
    while (fight && t >= fight.start + fight.interval) {
      if (fight.blocking) fight.enemy = Math.max(0, fight.enemy - 4 * fight.attack)
      else fight.hp -= fight.damage
      if (fight.hp <= 0 || !fight.enemy) return finish(!fight.enemy)
      fight.blocking = false
      fight.start += fight.interval
    }
    if (fight) fight.windup = (t - fight.start) / fight.interval
  }
  function tick() {
    const t = Math.max(state.time, now())
    const elapsed = t - state.time
    state.time = t
    const amount = simulate(Math.min(elapsed, offlineLimit))
    if (t - lastTap >= streakDuration) streak = 0
    if (fight) advanceFight(t)
    if (t - savedAt >= 3000) persist()
    return elapsed >= 30000 ? amount : 0
  }
  function save() {
    tick()
    return persist()
  }
  function tap() {
    tick()
    if (fight || !state.stock) return 0
    const amount = tapValue()
    state.stock--
    credit(amount)
    streak++
    state.taps++
    lastTap = state.time
    return amount
  }
  function buy(id) {
    tick()
    const item = upgrades.find(row => row[0] === id)
    if (!item || !canBuy(item)) return false
    state.cash -= price(item)
    state.levels[id]++
    persist()
    return true
  }
  function startFight() {
    tick()
    if (!ready()) return false
    const rank = state.rank
    const hp = 100 + 24 * state.levels.guard
    const enemy = [60,170,340,620,1050,1730,2900,4800][rank]
    streak = 0
    fight = {hp, maxHp: hp, enemy, maxEnemy: enemy, attack: 2 + state.levels.guard,
      damage: 24 + rank * 21, start: state.time, interval: 1800 - rank * 70,
      windup: 0, blocking:false, lastHit:-Infinity}
    return true
  }
  function hit() {
    tick()
    if (!fight || fight.blocking || state.time - fight.lastHit < 110) return false
    fight.lastHit = state.time
    fight.enemy = Math.max(0, fight.enemy - fight.attack)
    if (!fight.enemy) finish(true)
    return true
  }
  function block() {
    tick()
    if (!fight || fight.blocking || fight.windup < 0.7) return false
    fight.blocking = true
    return true
  }
  function prestige() {
    tick()
    if (state.rank !== ranks.length - 1 || state.prestige >= 900) return false
    state = initial(state.prestige + 1)
    result = ''
    streak = 0
    persist()
    return true
  }
  function view() {
    const {cash,earned,taps,rank,prestige,levels,stage,stock,progress,batches} = state
    const descriptions = {
      pitch: '+$' + 2*boost() + '/sale',
      runner: '+1 sale every 8s',
      bag: '+8 yield · +24 slots',
      guard: '+24 HP · +1 damage',
      grower: tier()===1 ? 'Plant & tend · +1/4s' : 'Orbit & pulse · +1/4s',
      packer: tier()===1 ? 'Cut to pack · +1/3s' : 'Frost & pack · +1/3s'
    }
    const growth = stage==='grow' ? (state.age+state.bonus)/duration() : 0
    const items = upgrades.map(item => {
      const [id,name,,,unlock] = item
      return {id,name,unlock,desc:descriptions[id],level:levels[id],cost:price(item),canBuy:canBuy(item)}
    })
    return {cash,earned,taps,rank,prestige,...ranks[rank], nextTitle: ranks[rank+1] ? ranks[rank+1].title : '',
      stock,capacity:capacity(),yield:batchSize(),stage,progress,batches,required:gestures[stage],
      full:full(),growth,canTend:canTend(),seconds:stage==="grow"?Math.ceil((duration()-state.age-state.bonus)/1000):0,
      ready:ready(), tap:tapValue(), idle:idle(), combo:combo(), streak,
      comboLeft:streak ? Math.max(0, 1 - (state.time-lastTap)/streakDuration) : 0,
      fight:fight && {...fight},result,items}
  }
  const offline = tick()
  if (offline || migrated) persist()
  return {ranks,view,tap,tick,save,work,buy,startFight,hit,block,prestige,offline,clearResult(){result=''}}
})
