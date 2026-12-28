'use strict'
const $ = s => document.querySelector(s)
const paths = {
  grower:"M7 15V9H4L1 6V3h3l4 4V5l4-4h4v4l-4 4H9v6z",
  packer:"M1 4l7-3 7 3-7 3zM1 6l6 3v6l-6-3zm14 0-6 3v6l6-3z",
  crew:"M6 2h4v5H6zM0 4h4v4H0zm12 0h4v4h-4zM5 9h6v1h1v5H4v-5h1zM0 10h3v4H0zm13 0h3v4h-3z",
  crown:'M0 3h2v2h2v2h1V5h1V3h1V1h2v2h1v2h1v2h1V5h2V3h2v4h-1v5H1V7H0zM1 13h14v2H1z',
  pin:'M5 1h6v1h2v2h1v5h-2v2h-1v2H9v2H7v-2H5v-2H4V9H2V4h1V2h2zm1 4v4h4V5z',
  bolt:'M8 0h6l-4 6h4L4 16l2-7H2z',
  clock:'M5 1h6v1h2v1h1v2h1v6h-1v2h-1v1h-2v1H5v-1H3v-1H2v-2H1V5h1V3h1V2h2zm0 2v1H4v1H3v6h1v1h1v1h6v-1h1v-1h1V5h-1V4h-1V3zM7 4h2v4h2v2H7z',
  info:'M5 1h6v1h2v1h1v2h1v6h-1v2h-1v1h-2v1H5v-1H3v-1H2v-2H1V5h1V3h1V2h2zM7 4v2h2V4zm0 3v5h2V7z',
  arrow:'M5 2h2v2h2v2h2v4H9v2H7v2H5v-3h2V9h2V7H7V5H5z',
  money:'M0 3h16v10H0zm3 2v1H2v4h1v1h10v-1h1V6h-1V5zm4 1h2v1h1v2H9v1H7V9H6V7h1z',
  up:'M1 7l7-6 7 6-2 2-5-4-5 4zm0 6 7-6 7 6-2 2-5-4-5 4z',
  swords:'M0 0l4 1 8 9 2-2 1 1-2 3 3 2-2 2-2-3-3 2-1-1 2-2-9-8zm16 0-1 4-5 4-2-2 4-5zM6 8l2 2-2 2 2 2-1 1-3-2-2 3-2-2 3-2-2-3 1-1 2 2z',
  city:'M0 6h4v9H0zM5 2h2V0h1v2h2v13H5zm2 2v2h1V4zm0 4v2h1V8zm4-1h2V5h2v2h1v8h-5z',
  on:'M1 6h3l5-5v14l-5-5H1zm10-2h2v2h-2zm2 2h2v4h-2zm-2 4h2v2h-2z',
  off:'M1 6h3l5-5v14l-5-5H1zm9 0 1-1 2 2 2-2 1 1-2 2 2 2-1 1-2-2-2 2-1-1 2-2z',
  pitch:'M1 2h14v9H8l-5 4v-4H1zm2 4v2h2V6zm4 0v2h2V6zm4 0v2h2V6z',
  runner:'M10 0h4v4h-4zM5 4h5l2 3h4v2h-5L9 7 8 9l3 2v5H9v-4L5 9l2-3H5L3 9 1 8zm0 6 2 2-3 3H0v-2h3z',
  guard:'M1 3l7-3 7 3v6l-2 3-5 4-5-4-2-3zm7 0v10l4-4V5z',
  bag:'M2 1h12v2H2zm1 3h10l2 10H1zm2 7v1h6v-1H9V9H7v2z',
  club:'M6 2l9-2v12h-5V9h3V5L8 6v8H2v-3h4z',
  fleet:'M0 8h2l2-5h8l2 5h2v6h-3v-2H3v2H0zm4-1h8l-1-2H5zM2 9v1h3V9zm9 0v1h3V9z'
}
const icon = name => '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" d="'+paths[name]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
const money = n => {
  if(n<10000) return '$'+Math.floor(n).toLocaleString('en-US')
  const power=Math.min(5,Math.floor(Math.log10(n)/3))
  return '$'+parseFloat((n/1000**power).toPrecision(3))+['','K','M','B','T','Q'][power]
}
let tab="street", mode="", context, noticeTimeout, lastPanel=""
let muted=false
try {muted=localStorage.mute==='true'} catch {}
function sound(frequency=450,length=.08,end=frequency*1.4){
  if(muted || !window.AudioContext) return
  context ||= new AudioContext()
  if(context.state==='suspended') context.resume()
  const t=context.currentTime, tone=context.createOscillator(), gain=context.createGain()
  tone.type='triangle'
  tone.frequency.setValueAtTime(frequency,t)
  tone.frequency.exponentialRampToValueAtTime(end,t+length)
  gain.gain.setValueAtTime(.15,t)
  gain.gain.exponentialRampToValueAtTime(.001,t+length)
  tone.connect(gain).connect(context.destination)
  tone.start(t)
  tone.stop(t+length)
}
function volume(){
  $('#sound').innerHTML=icon(muted?'off':'on')
  $('#sound').setAttribute('aria-pressed',!muted)
}
volume()
$('#sound').onclick=()=>{
  muted=!muted
  try {localStorage.mute=muted} catch {}
  volume()
  sound()
}
function notice(message){
  const el=$('#notice')
  el.hidden=false
  el.textContent=message
  clearTimeout(noticeTimeout)
  noticeTimeout=setTimeout(()=>el.hidden=true,1900)
}
function modal(name,body){
  mode=name
  $('#notice').hidden=true
  $('#overlay').hidden=!name
  $('.modal').innerHTML=body||''
  $('.modal').scrollTop=0
}
const main=$('main')
const motion=StreetMotion(main)
const stages=[null,['plant','grow','cut','trim','pack'],['orbit','pulse','frost','pack']]
const labels={plant:'Grow weed',grow:'Tend crop',cut:'Cut buds',trim:'Trim buds',pack:'Pack bags',orbit:'Start orbit',pulse:'Sync pulses',frost:'Catch frost'}
const colors={pitch:'#a992ff',runner:'#60e9aa',guard:'#77baff',bag:'#ffd267',grower:'#97ea76',packer:'#ff99b1'}
let workshop=null, lastStage='', lastStock='', previous
const level=(v,id)=>v.items.find(i=>i.id===id).level
const set=(s,t)=>{
  const el=$(s)
  if(el.textContent!==String(t)) el.textContent=t
}
function setIcon(selector,id){
  const el=$(selector)
  if(el.dataset.name!==id){
    el.dataset.name=id
    el.innerHTML=icon(id)
  }
}
function bounce(el){
  el.animate([{transform:'scale(1.16)'},{transform:'scale(.96)'},{transform:'scale(1)'}],270)
}
function message(title,body,label='Got it',action=()=>{},alt='',other=()=>{}){
  modal('message','<h2>'+title+'</h2><p>'+body+'</p><button class="primary" id="ok">'+label+'</button>'+(alt?'<button class="secondary" id="alt">'+alt+'</button>':''))
  function close(fn){
    Game.clearResult()
    modal('')
    fn()
    draw()
  }
  $('#ok').onclick=()=>close(action)
  if(alt) $('#alt').onclick=()=>close(other)
}
$('#help').onclick=()=>message('How to play',
  'Start in Grow. Plant a crop, tend it to speed up the clock, then cut, trim and pack. Each Street tap sells one bag. Ten quick taps raise your multiplier up to 5×. A 1.4 second pause breaks the streak.</p><p>Buy gear in Crew. Beat Knuckles to hire growers and packers. Beat Red Vic to hire runners. Workers repeat your actions for up to 8 hours away. Finish the first batch of each tier to activate them.</p><p>Open Turf to fight. Spending never lowers your progress. Every win doubles your base price. Beat Big Mona to unlock the second circuit.</p><p>Progress saves on this device.')
function select(page){
  if(mode) return
  if(workshop && page!=='work'){
    workshop()
    workshop=null
    lastStage=''
  }
  tab=page
  lastPanel=''
  document.querySelectorAll('.page').forEach(el=>el.hidden=el.id!==page)
  document.querySelectorAll('nav button').forEach(el=>el.classList.toggle('active',el.dataset.go===tab))
  const scroll=$('#'+page+' .scroll')
  if(scroll) scroll.scrollTop=0
  draw()
}
document.querySelectorAll('[data-go]').forEach(el=>el.onclick=()=>select(el.dataset.go))
$('#rank').onclick=()=>select('turf')
function sell(e){
  if(mode || tab!=='street') return
  const amount=Game.tap(), v=Game.view()
  if(!amount) return select('work')
  sound(340+v.combo*65+(v.streak%10)*16)
  motion.sale(e,amount,money(amount),v.combo)
  bounce($('#cash'))
  if(v.streak%10===0 && v.streak<=40){
    bounce($('#combo'))
    sound(620,.16,1380)
  }
  draw()
}
$('#scene').onclick=$('#sell').onclick=sell
function street(v){
  set('#cash',money(v.cash))
  set('#district',v.district)
  set('#tap','+'+money(v.tap))
  set('#idle',v.idle?(v.idle>=1000?money(v.idle):'$'+Number(v.idle.toFixed(2)))+'/s':level(v,'runner')?'No stock':'Solo')
  $('#scene').classList.toggle('high',v.tier===2)
  setIcon('#productIcon',v.tier===1?'grower':'packer')
  set('#inventory',v.product+' · '+(level(v,'bag')?'Backpack':'Pockets'))
  set('#capacity',v.stock+' / '+v.capacity)
  if(lastStock!==v.stock+'/'+v.capacity){
    const n=20, filled=Math.ceil(n*v.stock/v.capacity)
    const slots=$('#slots')
    if(!slots.childElementCount) slots.innerHTML='<b></b>'.repeat(n)
    Array.from(slots.children).forEach((slot,i)=>slot.classList.toggle('filled',i<filled))
    lastStock=v.stock+'/'+v.capacity
  }
  setIcon('#symbol',v.stock?'money':v.tier===1?'grower':'bolt')
  set('#verb',v.stock?'Sell bag':labels[v.stage]+(v.seconds?' · '+v.seconds+'s':''))
  $('#combo').hidden=!v.stock
  $('#sell').classList.toggle('loaded',!!v.stock)
  set('#combo','×'+v.combo)
  $('#timer').style.width=(v.stock?v.comboLeft:v.growth)*100+'%'
  set('#title',v.rank===8?'Kingpin':'Lv '+(v.rank+1)+' · '+v.title)
  set('#goal',!v.goal?'New dynasty ›':v.ready?'Fight '+v.boss+' ›':money(v.earned)+' / '+money(v.goal)+' ›')
  $('#progress').style.width=(v.goal?Math.min(1,v.earned/v.goal):1)*100+'%'
  $('#rank').classList.toggle('unlocked',v.ready)
}
function produce(v){
  if(lastStage!==v.tier+v.stage){
    if(workshop) workshop()
    lastStage=v.tier+v.stage
    const sequence=stages[v.tier]
    $('#steps').innerHTML=sequence.map((s,i)=>'<span class="'+(s===v.stage?'current':i<sequence.indexOf(v.stage)?'done':'')+'">'+s+'</span>').join('')
    const container=$('#workshop')
    container.replaceChildren()
    workshop=Workshop.mount(container,v,()=>{
      const success=Game.work(v.stage)
      if(!success && Game.view().full && v.stage==='pack') notice('Sell some bags to make room')
      requestAnimationFrame(draw)
      return success
    },sound)
  }
  workshop.update(v)
  set('#batchLabel',v.product+' · Batch '+(v.batches+1))
  set('#workStatus',v.full?'Make room for '+v.yield:'+'+v.yield+' bags on finish')
  set('#return',v.stock?'Sell '+v.stock+' ›':'Street ›')
  $('#return').classList.toggle('available',!!v.stock)
}
function shop(v){
  set('#owned','Level '+(v.rank+1)+' / 9')
  const key=JSON.stringify(v.items)+!!v.batches
  if(key===lastPanel) return
  lastPanel=key
  $('#shop').innerHTML=v.items.map(item=>{
    const {id,level,name,cost,unlock,desc,canBuy}=item
    const locked=unlock>v.rank
    return '<div class="item '+(locked?'locked':'')+'"><i class="tile" style="color:'+colors[id]+'">'+icon(id)+'</i><div><span>'+name+'</span><small>LV '+level+'</small><p>'+desc+'</p></div><button data-buy="'+id+'" class="'+(canBuy?'buy':'')+'">'+(locked?'Lv '+(unlock+1):money(cost))+'</button></div>'
  }).join('')+'<p>'+(v.batches?'Workers use your inventory. Full pockets pause production.':'Finish one batch in '+(v.tier===1?'Grow':'Circuit')+' to get workers started.')+'</p>'
}
$('#shop').onclick=e=>{
  const button=e.target.closest('button')
  if(!button)return
  const id=button.dataset.buy, v=Game.view(), item=v.items.find(t=>t.id===id)
  if(Game.buy(id)){
    sound(600,.18,1400)
    draw()
    const el=$('[data-buy="'+id+'"]')
    bounce(el)
    motion.upgrade(el)
    notice(item.name+' · Level '+(item.level+1))
  }else notice(item.unlock>v.rank?'Defeat '+Game.ranks[item.unlock-1].boss:'Need '+money(Math.ceil(item.cost-v.cash))+' more')
}
function turf(v){
  const key=[v.rank,v.ready,v.prestige,!!v.batches].join('/')
  if(lastPanel!==key){
    lastPanel=key
    main.dataset.rank=v.rank
    const goal=v.goal?'<div class="row"><span>Street earnings</span><small id="target"></small></div><div class="rail"><div id="targetBar"></div></div><button class="primary" id="start" '+(v.ready?'':'disabled')+'>'+(v.ready?'Fight '+v.boss:!v.batches?'Finish one batch first':'Reach '+money(v.goal)+' to fight')+'</button>':'<button class="primary" id="restart">New dynasty · 2× income</button>'
    $('#rivals').innerHTML='<div class="panel"><div class="portrait"></div><label>'+v.district+' · '+v.title+'</label><h2>'+(v.boss||'Kingpin')+'</h2><p>'+v.story+'</p>'+goal+'</div><label>Dynasty '+(v.prestige+1)+' · Turf map</label>'+
      Game.ranks.map((r,i)=>'<div class="item '+(i===v.rank?'current':'')+'"><i class="tile">'+(i+1)+'</i><div><span>'+r.district+'</span><p>'+r.title+(r.boss?' · '+r.boss:'')+'</p></div><b>'+(i<v.rank?'WON':i===v.rank?'HERE':i===4?'COKE':i===8?'CROWN':money(r.goal))+'</b></div>').join('')
  }
  if(v.goal){
    set('#target',money(v.earned)+' / '+money(v.goal))
    $('#targetBar').style.width=Math.min(1,v.earned/v.goal)*100+'%'
  }
}
$('#rivals').onclick=e=>{
  if(e.target.id==='start') startBattle()
  if(e.target.id==='restart')message('New dynasty?','Reset your rank, bags, cash and crew for double base income in the next dynasty.','Keep empire',()=>{},'Reset and double',()=>{Game.prestige();select('street')})
}
function startBattle(){
  if(!Game.startFight())return
  mode='battle'
  const arena=$('#arena')
  arena.hidden=false
  $('#notice').hidden=true
  Battle.start(arena,sound,()=>{
    arena.hidden=true
    const v=Game.view()
    if(v.result==='win'){
      sound(500,.4,1400)
      motion.win()
      message(v.rank===4?'Coke unlocked':v.rank===8?'Kingpin!':'Level '+(v.rank+1)+' · '+v.district,'Base price doubled. '+v.story,v.rank===4?'Enter circuit':'Back to street',()=>select(v.rank===4?'work':'street'))
    }else{
      sound(220,.4,50)
      message('Knocked out','You kept your cash. Hire bodyguards for more health and damage, or block in the green zone for a counter.','Try again',startBattle,'Back to crew',()=>select('crew'))
    }
  })
}
function draw(){
  if(mode==='battle')return
  const v=Game.view()
  if(previous && !mode){
    if(v.batches>previous.batches && tab==='work'){
      motion.pack(v.yield)
      sound(530,.22,1550)
      notice('+'+v.yield+' '+v.product.toLowerCase()+' packed')
      bounce($('#return'))
    }else if(v.ready && !previous.ready && tab!=='turf'){
      notice(v.boss+' is ready in Turf')
      motion.upgrade($('nav [data-go=turf]'))
    }
  }
  previous=v
  motion.update(v,tab==='street'&&!mode)
  $('nav [data-go=turf]').classList.toggle('ready',v.ready && tab!=='turf')
  $('nav [data-go=work]').classList.toggle('ready',!v.stock && tab!=='work')
  set('#workTab',v.tier===1?'Grow':'Circuit')
  if(tab==='street') return street(v)
  if(tab==='turf') return turf(v)
  const strip=$('#'+tab+' .strip')
  set('#'+tab+' .balance',money(v.cash))
  const pouch=strip.querySelector('.pouch')
  const count=v.stock+' / '+v.capacity
  if(pouch.dataset.count!==count){
    pouch.dataset.count=count
    pouch.innerHTML='<i>'+icon('bag')+'</i>'+count+' ›'
  }
  if(tab==='crew') shop(v)
  if(tab==='work') produce(v)
}
function update(){
  if(document.hidden) return
  const away=Game.tick()
  if(away>=1&&!mode) message('Welcome back','Your crew sold '+money(away)+' worth of bags while you were away.','Continue')
  draw()
}
draw()
if(Game.offline>=1) message('Welcome back','Your crew earned '+money(Game.offline)+' while you were away.','Continue')
setInterval(update,50)
document.addEventListener('visibilitychange',()=>document.hidden?Game.save():update())
window.addEventListener('pagehide',Game.save)
