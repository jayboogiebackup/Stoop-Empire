'use strict'
const $ = s => document.querySelector(s)
const paths = {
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
let tab=0, mode='', context, noticeTimeout, lastPanel=''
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
  $('#overlay').hidden=!name
  $('.modal').innerHTML=body||''
  $('.modal').scrollTop=0
}
function closeModal(){
  Game.clearResult()
  modal('')
  draw()
}
function message(title,body,action='Got it'){
  modal('message','<h2>'+title+'</h2><p>'+body+'</p><button class="primary" id="ok">'+action+'</button>')
  $('#ok').onclick=closeModal
}
$('#help').onclick=()=>message('How to play',
  'Tap the street scene or the gold button to sell. Every 10 quick taps adds a multiplier up to 5×. A 1.4 second pause breaks the streak.</p><p>Buy Fast Talk for bigger sales. Runners earn while you’re away for up to 8 hours. Spending never reduces rank progress.</p><p>Beat each rival to double income. Bodyguards add health and power. Reach Kingpin to start a new dynasty with a permanent boost.</p><p>Progress saves on this device.')
function sell(){
  if(mode) return
  const amount=Game.tap(), v=Game.view()
  const pop=document.createElement('span')
  pop.className='pop'
  pop.textContent='+'+money(amount)
  pop.style.left=(46+Math.random()*34)+'%'
  pop.style.top='67%'
  $('#scene').append(pop)
  setTimeout(()=>pop.remove(),750)
  sound(340+v.combo*65+(v.streak%10)*16)
  draw()
}
$('#scene').onclick=$('#sell').onclick=sell
const tabs=[...document.querySelectorAll('nav button')]
function select(index){
  tab=index
  tabs.forEach((el,i)=>el.classList.toggle('active',i===index))
  draw()
  $('article').scrollTop=0
}
tabs.forEach((el,i)=>el.onclick=()=>select(i))
$('#rank').onclick=()=>select(Game.view().ready?1:2)
const colors={pitch:'#a992ff',runner:'#60e9aa',guard:'#77baff',bag:'#ffd267',club:'#ff76ab',fleet:'#fc9356'}
function upgrades(v){
  const items=Object.keys(colors).map(id=>v.items.find(item=>item.id===id))
  return items.map(item=>{
    const {id,level,name,cost,unlock,desc,canBuy}=item
    const locked=unlock>v.rank
    return '<div class="item '+(locked?'locked':'')+'"><i class="tile" style="color:'+colors[id]+'">'+icon(id)+'</i><div><span>'+name+'</span><small>LV '+level+'</small><p>'+(locked?Game.ranks[unlock].title:desc)+'</p></div><button data-buy="'+id+'" class="'+(canBuy?'buy':'')+'">'+(locked?'Rank '+(unlock+1):money(cost))+'</button></div>'
  }).join('')
}
function challenge(v){
  if(!v.goal) return '<div class="panel"><h2>City secured</h2>All six rivals defeated. Open Empire to start your next dynasty.</div>'
  return '<div class="panel"><label>TURF FIGHT</label><h2>'+v.boss+'</h2><p>Tap Strike to attack. Tap Block when the meter reaches green to counter for 4× damage. Hire bodyguards for extra HP and power.</p><button class="primary" id="start" '+(v.ready?'':'disabled')+'>'+(v.ready?'Fight '+v.boss:'Earn '+money(v.goal)+' total to fight')+'</button></div>'
}
function empire(v){
  return '<div class="panel"><label>DYNASTY '+(v.prestige+1)+' · '+v.product.toUpperCase()+'</label><h2>'+v.district+'</h2><p>'+v.story+'</p>'+(v.goal?'Next up · '+v.nextTitle+' at '+money(v.goal)+' + victory':'<button class="primary" id="restart">New dynasty · 2× income</button>')+'</div>'+
    Game.ranks.map((r,i)=>'<div class="item"><div><span>'+r.title+'</span><p>'+r.district+'</p></div>'+(i<v.rank?'Cleared':i===v.rank?'Current':'Rank '+(i+1))+'</div>').join('')
}
$('article').onclick=e=>{
  const button=e.target.closest('button')
  if(!button) return
  const id=button.dataset.buy
  if(id){
    const v=Game.view(), item=v.items.find(t=>t.id===id)
    if(Game.buy(id)){
      sound(600,.18,1400)
      notice(item.name+' · Level '+(item.level+1))
    }else notice(item.unlock>v.rank?'Reach '+Game.ranks[item.unlock].title:'Need '+money(Math.ceil(item.cost-v.cash))+' more')
  }
  if(button.id==='start' && Game.startFight()) startBattle()
  if(button.id==='restart'){
    message('Start over?','Reset cash, rank and upgrades for double income in your next dynasty.','Keep empire')
    $('#ok').insertAdjacentHTML('afterend','<button class="primary" id="confirm">Reset and double</button>')
    $('#confirm').onclick=()=>{Game.prestige(); closeModal(); select(0)}
  }
  draw()
}
let previous
function startBattle(){
  previous=null
  $('#notice').hidden=true
  modal('battle','<div class="row"><div class="health">Jay · <span id="hp"></span><div class="rail"><div id="me"></div></div></div><div class="health">'+Game.view().boss+' · <span id="enemy"></span><div class="rail"><div id="them"></div></div></div></div><div class="duel"></div><label>BLOCK IN THE GREEN ZONE</label><div class="rail" id="wind"><div></div></div><div class="row"><button id="hit" class="primary">Strike</button><button id="block" class="primary">Block</button></div>')
  $('#hit').onclick=()=>{
    if(Game.hit()){
      sound(150,.12,42)
      $('.duel').animate([{transform:'translateX(5px)',filter:'brightness(1.5)'},{transform:'none'}],100)
    }
    draw()
  }
  $('#block').onclick=()=>{
    if(Game.block()) sound(270,.17,840)
    else if(!Game.view().fight?.blocking) sound(90)
    draw()
  }
}
function battle(v){
  const f=v.fight
  if(!f){
    const won=v.result==='win'
    message(won?'Rank up · '+v.title:'Knocked out',won?'All income doubled. '+v.story:'You kept your cash. Upgrade Bodyguard or block in the green zone to counter the next punch.',won?'Back to the street':'Try again')
    if(won) select(0)
    else $('#ok').onclick=()=>{closeModal();if(Game.startFight()) startBattle(); draw()}
    if(!won){
      $('#ok').insertAdjacentHTML('afterend','<button style="width:100%;height:46px" id="leave">Back to upgrades</button>')
      $('#leave').onclick=()=>{closeModal();select(0)}
    }
    sound(won?500:220,.4,won?1400:50)
    return
  }
  if(previous && previous.start!==f.start){
    const guarded=previous.hp===f.hp
    const text=document.createElement('b')
    text.textContent=guarded?'COUNTER!':'−'+f.damage
    text.style.left=guarded?'72%':'24%'
    text.style.color=guarded?'#71ffc4':'#ff677b'
    $('.duel').append(text)
    setTimeout(()=>text.remove(),700)
    sound(guarded?700:130,.18,guarded?1100:40)
  }
  previous=f
  set('#hp',f.hp)
  set('#enemy',f.enemy)
  width('#me',f.hp/f.maxHp)
  width('#them',f.enemy/f.maxEnemy)
  width('#wind div',f.windup)
  $('#block').classList.toggle('now',f.windup>=.7)
  set('#block',f.blocking?'Guarded':f.windup>=.7?'Block now!':'Block')
}
function set(s,t){
  const el=$(s)
  if(el.textContent!==String(t)) el.textContent=t
}
function width(s,n){$(s).style.width=100*Math.min(1,n)+'%'}
function draw(){
  const v=Game.view()
  if(mode==='battle') return battle(v)
  set('#cash',money(v.cash))
  $('#scene').classList.toggle('high',v.rank>=4)
  set('#district',v.district)
  set('#idle',money(v.idle))
  set('#tap','+'+money(v.tap))
  set('#level',v.rank+1)
  set('#title',v.title)
  set('#goal',!v.goal?'City secured':v.ready?'Fight '+v.boss+'!':money(v.earned)+' / '+money(v.goal))
  width('#progress',v.goal?v.earned/v.goal:1)
  set('#verb',v.rank===6?'Sell crates':'Sell '+v.product.split(' ').pop())
  set('#combo','×'+v.combo)
  width('#timer',v.comboLeft)
  tabs[1].classList.toggle('ready',v.ready)
  const panel=[upgrades,challenge,empire][tab](v)
  if(lastPanel!==panel){
    $('article').innerHTML=panel
    lastPanel=panel
  }
}
select(0)
function update(){
  const away=Game.tick()
  if(away>=1&&!mode) message('Welcome back','Your crew made '+money(away)+' while you were away.','Collect')
  draw()
}
if(Game.offline>=1) message('Welcome back','Your crew made '+money(Game.offline)+' while you were away.','Collect')
setInterval(update,50)
document.addEventListener('visibilitychange',()=>document.hidden?Game.save():update())
window.addEventListener('pagehide',Game.save)
