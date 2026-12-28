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
    ['Corner Boy', 'Ash Street', 'Dope baggies', 250, 'Knuckles',
      'At 21, Jay still sleeps on his aunt’s couch. The rent’s late. Knuckles wants a cut of every baggie.'],
    ['Block Captain', 'Park Row', 'Dope bundles', 35000, 'Red Vic',
      'Jay paid the rent. Now his oldest friend Mo wants in, and Red Vic wants both of them off Park Row.'],
    ['Street Boss', 'The Narrows', 'Powder packs', 1000000, 'Saint',
      'Mo’s got the keys to a shuttered club. Saint’s crew has the only other set.'],
    ['District Boss', 'Neon Mile', 'Coke packs', 15000000, 'Big Mona',
      'The club stays full till sunrise. A single red rose from Mona arrives each night. Tonight there’s a deadline.'],
    ['Coke Baron', 'West Docks', 'Coke bricks', 150000000, 'The Judge',
      'Jay buys his aunt a house. She sends back the keys. The Judge is waiting at the empty place.'],
    ['City Boss', 'Highbridge', 'Coke crates', 1100000000, 'Crown',
      'One seat left at the table. Crown offers Mo a fortune to turn on Jay. Mo hands Jay the invitation.'],
    ['Kingpin', 'The Heights', 'Coke empire', 0, '',
      'The whole city answers to Jay. Back on Ash Street, his aunt still calls him Junior. Stay on top or start a new dynasty.']
  ].map(([title,district,product,goal,boss,story]) => ({title,district,product,goal,boss,story}))

  const upgrades = [
    // key, name, base price, price growth, unlock rank
    ['pitch', 'Fast Talk', 20, 1.34, 0],
    ['runner', 'Runner', 35, 1.29, 0],
    ['bag', 'Big Baggies', 350, 1.44, 1],
    ['guard', 'Bodyguard', 120, 1.7, 0],
    ['club', 'Nightclub', 3500, 1.4, 2],
    ['fleet', 'Motorcade', 95000, 1.45, 3]
  ]
  const KEY = 'stoop-empire-v1'
  const offlineLimit = 8 * 3600000
  const streakDuration = 1400
  const initial = prestige => ({
    cash: 0, earned: 0, rank: 0, taps: 0, prestige, time: now(),
    levels: {pitch:0, runner:0, bag:0, guard:0, club:0, fleet:0}
  })
  let state = initial(0)
  try {
    const data = JSON.parse(storage.getItem(KEY))
    const valid = n => Number.isFinite(n) && n >= 0
    if (data && ranks[data.rank] && Number.isInteger(data.rank) &&
        [data.time,data.cash,data.earned,data.taps,data.prestige].every(valid) &&
        Number.isInteger(data.prestige) && data.prestige <= 900 &&
        upgrades.every(([id]) => valid(data.levels[id]) && Number.isInteger(data.levels[id]) && data.levels[id] <= 999)) {
      // Reset the baseline if the phone clock moved backwards while closed.
      state = {...data,time:Math.min(now(),data.time)}
    }
  } catch (_) { /* A missing or damaged save starts a fresh run. */ }

  let fight = null, result = '', streak = 0, lastTap = -Infinity, savedAt = state.time
  const boost = () => 2 ** (state.rank + state.prestige)
  const idle = () => boost() * (state.levels.runner + 30 * state.levels.club + 1200 * state.levels.fleet)
  const combo = () => 1 + Math.min(4, Math.floor(streak / 10))
  const tapValue = () => boost() * (1 + state.levels.pitch) * (2 + state.levels.bag) * combo()
  const ready = () => !!ranks[state.rank].goal && state.earned >= ranks[state.rank].goal && !fight && !result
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
    if (win) state.rank++
    persist()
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
    const amount = idle() * Math.min(elapsed, offlineLimit) / 1000
    credit(amount)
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
    if (fight) return 0
    const amount = tapValue()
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
    const enemy = [60,225,580,1150,2200,3750][rank]
    streak = 0
    fight = {hp, maxHp: hp, enemy, maxEnemy: enemy, attack: 2 + state.levels.guard,
      damage: 24 + rank * 21, start: state.time, interval: 1800 - rank * 100,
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
    const {cash,earned,taps,rank,prestige,levels} = state
    const descriptions = {
      pitch: '+$' + boost() * (2 + levels.bag) + '/tap',
      runner: '+$' + boost() + '/sec',
      bag: '+$' + boost() * (1 + levels.pitch) + '/tap',
      guard: '+24 HP · +1 damage',
      club: '+$' + 30 * boost() + '/sec',
      fleet: '+$' + 1200 * boost() + '/sec'
    }
    const items = upgrades.map(item => {
      const [id,name,,,unlock] = item
      return {id,name,unlock,desc:descriptions[id],level:levels[id],cost:price(item),canBuy:canBuy(item)}
    })
    return {cash,earned,taps,rank,prestige,...ranks[rank], nextTitle: ranks[rank+1] ? ranks[rank+1].title : '',
      ready:ready(), tap:tapValue(), idle:idle(), combo:combo(), streak,
      comboLeft:streak ? Math.max(0, 1 - (state.time-lastTap)/streakDuration) : 0,
      fight:fight && {...fight},result,items}
  }
  const offline = tick()
  if (offline) persist()
  return {ranks,view,tap,tick,save,buy,startFight,hit,block,prestige,offline,clearResult(){result=''}}
})
