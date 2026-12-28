'use strict'
window.Battle = (() => {
  // Draw the same blocky glove from either side, swapping the cuff color.
  const glove = [
    '     ######     ',
    '  ###hhhlhl##   ',
    ' #hhllllldllh#  ',
    ' #lllhllldlll#  ',
    '##llldllldlll#  ',
    '#cllldllldlls#  ',
    '#cslldllldsss#  ',
    '#csssdssdsss#   ',
    '#cssss######    ',
    '#ccds#hlllss#   ',
    '#cccd#llsssd#   ',
    '##ccd#sssdd#    ',
    ' ####d#####     ',
    '     #          '
  ]
  const symbols = {
    punch: 'M0 3h3v3h1V2h3v4h1V2h3v4h1V3h3v6h-1V7H7v1H6v2h1V9h6v2h-2v2H3v-2H1V9H0zM3 14h8v2H3z',
    shield: 'M1 3l7-3 7 3v6l-2 3-5 4-5-4-2-3zM8 3v10l4-4V5z',
    pin: 'M4 1h8v2h2v6h-2v2h-2v2H9v2H7v-2H6v-2H4V9H2V3h2zm2 3v4h4V4z'
  }
  const icon = key => '<svg aria-hidden="true" viewBox="0 0 16 16"><path fill-rule="evenodd" d="'+symbols[key]+'"/></svg>'
  function health(name, n) {
    return '<div class="b-hp"><div>'+name+'</div><div class="b-life"><i></i><i></i></div><span></span> / '+n+' HP</div>'
  }
  function start(container, sound, onEnd) {
    const initial = Game.view()
    const f = initial.fight
    if (!f) return onEnd()
    const root = document.createElement('div')
    root.className = 'battle'
    root.innerHTML = `
      <div class="b-location">${icon('pin')}${initial.district} <span>•</span> Turf fight 0${initial.rank + 1}</div>
      <div class="b-hud">${health('Jay', f.maxHp)}<div class="b-vs">VS</div>${health(initial.boss, f.maxEnemy)}</div>
      <div class="b-alley"><canvas width="240" height="160"></canvas><div class="b-caption"></div></div>
      <div class="b-foot">
        <div class="b-cue" role="status"></div>
        <div class="b-gauge"><div></div><i></i></div>
        <div class="b-hint">Block in the green for a <em>4× counter</em></div>
        <div class="b-keys">
          <button id="hit">${icon('punch')}<span>Strike<small>${f.attack} DMG</small></span></button>
          <button id="block">${icon('shield')}<span>Block<small>${4*f.attack} DMG</small></span></button>
        </div>
      </div>`
    container.append(root)
    const el = s => root.querySelector(s)
    const ctx = el('canvas').getContext('2d')
    const bars = [...root.querySelectorAll('.b-hp')]
    const gauge = el('.b-gauge i')
    const cue = el('.b-cue')
    const caption = el('.b-caption')
    const events = []
    const rain = Array.from({length:44},()=>[Math.random()*240,Math.random()*180,.05+Math.random()*.13])
    let previous = f, ending = false, lastCue = '', lastHP = [], guarding = false
    let until = 0, lastCaption = '', side = 0
    const green = '#60ffbd', gold = '#ffce42', red = '#ff4f69'
    function say(text, color, duration) {
      until = performance.now()+duration
      lastCaption = text
      caption.style.color = color
      caption.textContent = text
      caption.animate([{transform:'scale(1.4) rotate(-6deg)'},{transform:'none'}],160)
    }
    function impact(type, amount) {
      const left = type==='hurt', special = type==='counter'
      const color = left ? red : special ? green : gold
      const x = left ? 64 : 179, y = special ? 58 : 60 + 14*(side++%2)
      events.push({x,y,left,color,time:performance.now(),special})
      const text = document.createElement('div')
      text.className = 'b-damage'
      text.textContent = '−'+amount
      text.style.color = color
      text.style.left = x/2.4 + (side%3-1)*6+'%'
      text.style.top = y/1.6+'%'
      el('.b-alley').append(text)
      setTimeout(()=>text.remove(),560)
      if (special) say('Counter! ×4',green,600)
      if (left) say('Hit!',red,400)
      if (left || special) {
        root.animate([{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'none'}],140)
      }
      sound(left?120:special?460:180,special?.22:.12,special?1080:44)
    }
    function rect(x,y,w,h,c) {
      ctx.fillStyle=c
      ctx.fillRect(Math.round(x),Math.round(y),w,h)
    }
    function effects(t, danger) {
      ctx.clearRect(0,0,240,160)
      for(const [x,y,v] of rain) {
        const py = (y+t*v)%180 - 10
        rect(x-py*.15,py,1,Math.round(v*26),'#d6c5ff5c')
      }
      if (danger || guarding) {
        const x = guarding ? 76 : 169
        const y = 15+Math.round(2*Math.sin(t/52))
        const c = guarding ? green : red
        rect(x-5,y-3,11,15,'#160e24')
        rect(x-3,y-5,7,18,'#160e24')
        rect(x-1,y-2,3,8,c)
        rect(x-1,y+8,3,3,c)
        for(let i=0;i<3;i++) {
          const px = guarding ? 102+i*6 : 136-i*6
          for(let k=-4;k<=4;k++) rect(px+(guarding?-1:1)*Math.abs(k),66+k,2,1,c)
        }
      }
      while(events.length && t-events[0].time>300) events.shift()
      for(const e of events) {
        const p=Math.max(0,t-e.time)/300
        const dir=e.left?-1:1
        if(p<.54) {
          const reach=1-Math.abs(p-.2)*3
          ctx.save()
          ctx.translate(Math.round(e.x-dir*(78-62*reach)),e.y)
          ctx.scale(dir,1)
          for(let j=0;j<4;j++) rect(-33+j*6,-13+8*j,33-j*6,2,e.color)
          const palette={h:'#fff2b8',l:'#ed9b5e',s:'#bb583e',d:'#582034',c:e.color,'#':'#120f27'}
          glove.forEach((row,i)=>{
            for(let k=0;k<row.length;k++) if(row[k]!==' ') rect(k*2-14,i*2-14,2,2,palette[row[k]])
          })
          ctx.restore()
        }
        if(p>=.13) {
          for(let j=0;j<16;j++){
            const a=j*Math.PI/8
            const radius=2+Math.sqrt(p-.13)*(j%2?23:37)
            const count=e.special?7:4
            for(let n=0;n<count*(1-p);n++) {
              rect(e.x+Math.cos(a)*(radius-n*2),e.y+Math.sin(a)*(radius-n*2),
                p<.5?3:2,2,n===0?'#fffad3':e.color)
            }
          }
        }
      }
    }
    function updateHealth(hp,enemy) {
      ;[hp,enemy].forEach((n,i)=>{
        if(n===lastHP[i]) return
        lastHP[i]=n
        bars[i].querySelector('span').textContent=n
        const percent=n/(i?f.maxEnemy:f.maxHp)
        bars[i].querySelectorAll('i').forEach(bar=>bar.style.transform='scaleX('+percent+')')
      })
    }
    function refresh(t) {
      if(!root.isConnected) return
      if(!ending) {
        const {fight:current,result} = Game.view()
        if(!current) {
          ending = true
          guarding = false
          const win = result==='win'
          if(!win) impact('hurt', previous.damage)
          else if(previous.blocking) impact('counter', previous.attack*4)
          updateHealth(win?previous.hp:0,win?0:previous.enemy)
          root.dataset.state='end'
          say('K.O.!',win?gold:red,900)
          cue.textContent=win?'Victory':'Defeat'
          setTimeout(()=>{root.remove();onEnd()},650)
        } else {
          if(previous.start!==current.start) {
            if(previous.hp===current.hp) impact('counter',current.attack*4)
            else impact('hurt',current.damage)
          }
          updateHealth(current.hp,current.enemy)
          guarding=current.blocking
          const state = guarding?'guard':current.windup>=.7?'danger':'strike'
          if(lastCue!==state) {
            root.dataset.state=state
            cue.textContent=guarding?'Guard up':state==='danger'?'Block now!':'Tap to strike'
            if(state==='danger') sound(670,.11,420)
            lastCue=state
          }
          previous=current
        }
      }
      if (lastCaption && t>=until) caption.textContent=lastCaption=''
      if(!ending) {
        const progress=Math.max(previous.windup,(Date.now()-previous.start)/previous.interval)
        gauge.style.left=Math.min(100,progress*100)+'%'
      }
      effects(t,root.dataset.state==='danger')
      requestAnimationFrame(refresh)
    }
    function action(hit) {
      if(ending || !Game.view().fight) return
      if(hit) {
        if(Game.hit()) impact('hit',previous.attack)
      } else if(Game.block()) {
        sound(320,.18,980)
      } else if(!Game.view().fight?.blocking) {
        say('Too early',gold,330)
        sound(100,.1,75)
      }
    }
    for(const key of ['hit','block']) {
      const button=el('#'+key)
      button.onpointerdown=e=>{if(e.button===0) action(key==='hit')}
      button.onclick=e=>{if(!e.detail || !window.PointerEvent) action(key==='hit')}
    }
    refresh(performance.now())
  }
  return {start}
})()
