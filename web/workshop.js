// A self-contained pixel workshop. The engine owns all inventory, time and rewards.
window.Workshop = (() => {
  'use strict'
  const tau = Math.PI*2
  const {sin,cos,round,min,max,hypot} = Math
  const gold = '#ffce42', cream = '#fffaab', mint = '#67ffb4', ink = '#110e25', ice = '#72e5ff'
  const orbit = [[96,25],[140,101],[52,101]]
  const stages = {
    plant:['Sow a seed','Drop the seed into the pot or tap it',[[96,52]]],
    grow:['Grow','Tap your plant to tend it',[[96,78]]],
    cut:['Harvest','Swipe or tap the glowing buds',[[53,75],[96,40],[139,75]]],
    trim:['Trim','Brush off the four leaves or tap them',[[52,45],[52,101],[140,45],[140,101]]],
    pack:['Bag up','Drag each piece into the bag or tap it',[[41,43],[41,77],[41,111],[132,45]]],
    orbit:['Star orbit','Trace the triangle or tap each star',orbit],
    pulse:['Pulse','Swipe through the beats or tap each one',[[36,78],[76,78],[116,78],[156,78]]],
    frost:['Frost','Shatter the ice locks • Swipe or tap',orbit]
  }

  // Draw the booth once per resize. All coordinates use a centered 192×146 stage.
  function backdrop(g,w,h,night) {
    let seed=24
    function rand(n) {
      seed = seed*16807 % 2147483647
      return Math.floor(seed/2147483647*n)
    }
    function rect(x,y,a,b,c){ g.fillStyle=c;g.fillRect(x,y,a,b) }
    rect(-w,-h,w*2,h*2,'#1e142e')
    for(let row=-Math.ceil(h/10);row<10;row++){
      for(let x=-w+(row%2)*12;x<w;x+=25)
        rect(x,row*10,24,9,['#302141','#322240','#291e3a','#392548'][rand(4)])
    }
    // Window frame, sunset, distant roof silhouettes, illuminated apartments.
    rect(20,-h,152,h+98,ink)
    rect(22,-h,148,h+94,'#644076')
    const sky=g.createLinearGradient(0,-10,0,85)
    sky.addColorStop(0,night?'#111142':'#341c65')
    sky.addColorStop(.62,night?'#262784':'#aa4588')
    sky.addColorStop(1,night?'#297fbe':'#ff9862')
    rect(26,-h,140,h+88,sky)
    for(let i=0;i<80;i++)rect(27+rand(137),rand(72)-14,1+rand(2),1,'#ffc2f475')
    for(let i=0;i<25;i++)rect(28+rand(110),rand(42)+15,rand(26),1+rand(2),'#ecd0ff20')
    for(let row=0;row<2;row++){
      for(let x=26;x<166;){
        const y=rand(30)+(row?42:22),a=9+rand(12)
        rect(x+3,y-4,6,4,row?'#231837':'#5a3277')
        rect(x+4,y-11,1,7,row?'#231837':'#5a3277')
        rect(x+4,y-12,1,1,'#ff9399')
        rect(x,y,min(166-x,a),91-y,row?'#211937':'#472864')
        for(let i=x+2;i<min(x+a-2,163);i+=4)
          for(let j=y+3;j<86;j+=6)
            if(rand(4))rect(i,j,2,3,['#ffa576','#ffa5ce','#695398','#755ea3'][rand(4)])
        x+=a
      }
    }
    for(const x of [26,57,133,164]){
      rect(x,-h,4,h+92,ink)
      rect(x,-h,1,h+90,'#804c8e')
    }
    for(const y of [17,87])rect(25,y,143,4,ink)
    // Side racks and jars.
    for(const side of [-1,1]){
      g.save()
      g.translate(96,0)
      g.scale(side,1)
      for(const y of [28,64,94]){
        rect(66,y,w,6,ink)
        rect(66,y,w,2,'#986181')
        rect(70,y+6,4,7,ink)
        for(let i=72;i<w;i+=17){
          const height=rand(8)+12
          rect(i-1,y-height-2,15,height+2,ink)
          rect(i,y-height,13,height-2,'#463a60')
          rect(i+1,y-height+6,11,height-9,['#48997e','#99648c','#a36d55'][rand(3)])
          rect(i+1,y-height-3,11,4,'#a66e78')
          rect(i+2,y-height-3,8,1,'#ffd98f')
          rect(i+2,y-height+2,2,height-8,'#ffe7f475')
        }
      }
      g.restore()
    }
    rect(-w,95,w*2,h,'#21162c')
    for(let y=97;y<h;y+=13){
      rect(-w,y,w*2,11,night?'#24204a':'#50324b')
      rect(-w,y,w*2,1,night?'#453f78':'#96586a')
      for(let i=0;i<w/6;i++)rect(rand(w*2)-w,y+rand(9)+2,rand(18)+4,1,'#1b10354a')
    }
    // Lamp.
    for(const x of [51,140])rect(x,-h,2,h+6,ink)
    rect(39,2,114,7,ink)
    rect(42,0,108,5,'#544063')
    rect(43,0,106,1,'#ad7090')
    rect(43,6,106,4,night?ice:'#ffa244')
    rect(45,6,102,3,night?'#edffff':'#fffec0')
    g.beginPath()
    g.moveTo(43,10);g.lineTo(149,10);g.lineTo(188,133);g.lineTo(4,133);g.closePath()
    const light=g.createLinearGradient(0,10,0,137)
    light.addColorStop(0,night?'#76dfff55':'#ffcd6a5a')
    light.addColorStop(1,'#ffffff00')
    g.fillStyle=light;g.fill()
    const shade=g.createRadialGradient(96,69,35,96,80,125)
    shade.addColorStop(0,'#0b091700')
    shade.addColorStop(1,'#0b09179c')
    rect(-w,-h,w*2,h*2,shade)
  }
  // Pixel clusters, from darkest outline through the highlight.
  const nug = [
    '     00   ','   00220  ','  0234530 ',' 02353420 ',' 02423530 ',
    '0234342230','0243523410','0132234230','0123343210',' 01221110 ','  000000  '
  ]
  const leaf = [
    '       0     ','      030    ','   0 0430   0','  0300430 0420',
    '  04304300420','  0243420420 ','0  02432420  ','0320023420000',
    ' 023223333220','  0012322000 ','  022311320  ','  00020 000  ','     0       '
  ]
  const green = [ink,'#205339','#3f9344','#7ec944','#c5f764','#ffc444']
  const blue = [ink,'#423f9c','#537fff','#66dafa','#e4ffff','#d789ff']
  const leafColors=[ink,'#12504a','#218961','#44c56a','#9bea62']
  const seedSprite=['   000  ','  04520 ',' 045420 ','0443220 ','0433320 ','0233210 ',' 01110  ','  000   ']
  function mount(container,view,onComplete,sound=()=>{}){
    const stage=view.stage, [title,tip,points]=stages[stage]
    const night=view.tier===2
    const room=document.createElement('div')
    room.className='ws-room'
    room.innerHTML='<div class="ws-caption"><span class="ws-name"></span><div class="ws-track"></div><span class="ws-count"></span></div><canvas tabindex="0" role="button"></canvas><div class="ws-hint"></div>'
    container.replaceChildren(room)
    const canvas=room.querySelector('canvas'), ctx=canvas.getContext('2d',{alpha:false})
    const hint=room.querySelector('.ws-hint'), track=room.querySelector('.ws-track'), count=room.querySelector('.ws-count')
    room.querySelector('.ws-name').textContent=title
    track.innerHTML='<span><b></b></span>'.repeat(stage==='grow'?1:points.length)
    const bars=Array.from(track.querySelectorAll('b'))
    const bg=document.createElement('canvas')
    let v=view, scale=1, frame, closed=false, drag=null, last=0, time=0, flash=-1, hit=[0,0]
    const done=new Set()
    const particles=[], flights=[], trail=[]
    function resize(){
      scale=min(canvas.clientWidth/192,canvas.clientHeight/146)
      if(!scale)return
      const w=Math.ceil(canvas.clientWidth/scale/2),h=Math.ceil(canvas.clientHeight/scale/2)
      if(canvas.width===w*2&&canvas.height===h*2)return
      bg.width=canvas.width=w*2
      bg.height=canvas.height=h*2
      const b=bg.getContext('2d')
      b.translate(w-96,h-73)
      backdrop(b,w+96,h+73,night)
    }
    const observer=new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    function update(next){
      if(next.stage!==stage || closed)return
      v=next
      if(v.progress<done.size)done.clear()
      while(done.size<v.progress&&done.size<points.length)done.add(points.findIndex((_,i)=>!done.has(i)))
      const grow=stage==='grow', seal=stage==='pack'&&v.progress===3
      const waiting=grow&&!v.canTend || seal&&v.full
      const line=grow?(waiting?'Growing • Ready soon':'Tap your plant to speed up growth'):
        seal?(v.full?'Make room • Sell some packs first':'Swipe the zipper or tap to seal'):tip
      if(hint.textContent!==line){
        hint.textContent=line
        hint.classList.toggle('ws-wait',waiting)
        canvas.setAttribute('aria-label',title+'. '+line+'. Press Enter for one action.')
      }
      const value=grow?Math.ceil(v.seconds)+'s':v.progress+' / '+v.required
      if(count.textContent!==value)count.textContent=value
      bars.forEach((bar,i)=>bar.style.transform='scaleX('+(grow?v.growth:Number(i<v.progress))+')')
    }
    update(view)

    function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(round(x),round(y),round(w),round(h))}
    function disc(x,y,r,c,ry=r){
      ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(round(x),round(y),r,ry,0,0,tau);ctx.fill()
    }
    function line(x,y,x2,y2,w,c){
      ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()
    }
    function sprite(pattern,palette,x,y,size,flip=1){
      const w=pattern[0].length,h=pattern.length
      pattern.forEach((row,j)=>{
        for(let i=0;i<row.length;i++){
          if(row[i]!==' ')box(x+(flip===1?i-w/2:w/2-1-i)*size,y+(j-h/2)*size,size,size,palette[row[i]])
        }
      })
    }
    function glow(x,y,r,c){
      const a=ctx.createRadialGradient(x,y,1,x,y,r)
      a.addColorStop(0,c);a.addColorStop(1,'#ffffff00')
      box(x-r,y-r,r*2,r*2,a)
    }
    function star(x,y,r,c){
      box(x-1,y-r,2,r*2,c);box(x-r,y-1,r*2,2,c);box(x-2,y-2,4,4,c)
    }
    function ring(x,y,r=16){
      const a=r+1.3*sin(time*5)
      ctx.save()
      ctx.setLineDash([6,3]);ctx.lineDashOffset=-time*10
      ctx.beginPath();ctx.arc(round(x),round(y),a,0,tau)
      ctx.lineWidth=3;ctx.strokeStyle='#381e36';ctx.stroke()
      ctx.lineWidth=1.7;ctx.strokeStyle=cream;ctx.stroke()
      ctx.restore()
      star(x+cos(time*2)*a,y+sin(time*2)*a,3,cream)
    }
    function growRoom(){
      const adult=stage==='cut'
      const growth=adult?1:stage==='plant'?0:.12+v.growth*.88
      disc(96,131,48,'#130e26ad',8)
      box(71,97,50,37,ink)
      box(74,101,44,30,'#8c3441')
      box(78,102,34,28,'#c6553c')
      box(78,102,7,24,'#f8844a')
      box(81,111,2,8,'#ffb563')
      box(68,96,56,12,ink)
      box(70,97,52,8,'#f47740')
      box(73,99,35,3,'#ffb44e')
      box(116,97,6,8,'#b9463d')
      disc(96,96,28,ink,5)
      disc(96,96,25,'#6b3c40',3)
      for(let i=0;i<7;i++)box(76+i*6,95+i%2,3,1,'#c99064')
      // Embossed gold crown.
      box(90,117,12,6,gold);box(90,124,12,1,gold)
      for(let i=0;i<3;i++)box(90+i*5,114-(i%2)*2,2,5,cream)
      if(stage==='plant'){
        const y=52+sin(time*3)*3
        const dy=sin(time*5)*2
        glow(96,y,30,'#ffc63b9c')
        if(!drag){sprite(seedSprite,[ink,'#743434','#af5334','#ef8a31',gold,cream],96,y,3);ring(96,y,18)}
        for(let i=0;i<2;i++){
          line(90,76+dy+i*6,96,81+dy+i*6,2,gold)
          line(102,76+dy+i*6,96,81+dy+i*6,2,gold)
        }
        return
      }
      const top=96-growth*57
      line(96,96,96,top,6,ink);line(96,96,96,top,3,'#559542')
      for(const side of [-1,1]){
        const x=96+(25+17*growth)*side
        const y=96-22*growth
        line(96,91,x,y,5,ink);line(96,91,x,y,2,'#61c75b')
        for(let i=0;i<3;i++){
          const lx=96+(15+i*10)*side*growth
          const ly=92-(46-i*19)*growth+sin(time*2+i+side)*2
          line(96,ly+3,lx,ly,3,'#337e4d')
          sprite(leaf,leafColors,lx+side*5,ly-4,growth>.55?2:1,side)
        }
      }
      sprite(leaf,leafColors,96,top-6,2)
      if(adult)points.forEach(([x,y],i)=>{
        if(done.has(i))return
        glow(x,y,24,'#e2f55b85')
        sprite(nug,green,x,y,2)
        ring(x,y)
      })
      else if(v.canTend){
        ring(96,78,20)
        const y=71+sin(time*4)*2
        for(let i=0;i<9;i++)box(96-i,y+i*1.8,i*2+1,2,'#3e94ff')
        disc(96,y+15,8,'#3e94ff')
        box(92,y+12,3,6,'#abf5ff')
      }else{
        glow(96,top,32,'#a7ff522f')
        star(108,top,3+sin(time*5),cream)
      }
    }
    function trim(){
      disc(96,79,66,ink,60);disc(96,76,64,'#756485',59)
      disc(96,76,60,'#302b48',55);disc(96,76,56,'#201b34',50)
      for(let i=0;i<4;i++){
        if(done.has(i))continue
        const [x,y]=points[i]
        line(96,75,x,y,6,'#1d643d')
        sprite(leaf,leafColors,x,y,2,x<96?-1:1)
        ring(x,y,17)
      }
      sprite(nug,green,96,73+sin(time*3),5)
      star(108,57,3+sin(time*4),cream)
    }
    function pack(){
      const seal=v.progress>=3
      box(18,19,46,116,ink);box(20,21,42,112,'#72678c');box(22,24,38,106,'#262039')
      const palette=night?blue:green
      disc(132,130,38,'#110d2080',6)
      box(95,34,74,93,'#b7deff47')
      box(94,32,76,3,'#d0f6ff')
      for(const x of [94,168])box(x,34,2,93,'#c9e9ff')
      box(96,125,72,3,'#bcdaff')
      box(99,53,3,49,'#ffffff50')
      box(104,53,2,17,'#ffffff80')
      box(162,89,2,32,'#ffffff50')
      box(95,44,74,3,seal?gold:'#dfaaff')
      box(95,48,74,1,'#ffffffbe')
      for(let i=0;i<3;i++){
        const [x,y]=points[i]
        if(done.has(i)){
          const endX=113+i*19,endY=109-(i%2)*11,fly=flights[i]
          const p=fly?min(1,max(0,(time-fly.start)*3.75)):1
          const dx=fly?(fly.x-endX)*(1-p):0,dy=fly?(fly.y-endY)*(1-p):0
          sprite(nug,palette,endX+dx,endY+dy-28*sin(p*Math.PI),2,i%2?1:-1)
        }else if(drag?.index!==i){
          sprite(nug,palette,x,y,2)
          ring(x,y,14)
        }
      }
      if(!seal){
        const dx=sin(time*5)*2
        for(let i=0;i<2;i++){
          line(70+dx+i*6,72,76+dx+i*6,78,2,gold)
          line(70+dx+i*6,84,76+dx+i*6,78,2,gold)
        }
      }else{
        const x=96+((time*.65)%1)*66
        box(x-2,39,6,12,ink);box(x,40,3,9,cream)
        if(!v.full)ring(132,45)
      }
    }
    function circuit(){
      box(10,12,172,125,ink);box(12,14,168,121,'#474673')
      box(15,17,162,114,'#151838')
      for(let i=0;i<8;i++)box(16,18+i*15,160,1,'#272c54')
      for(let i=0;i<11;i++)box(20+i*15,18,1,112,'#272c54')
      if(stage==='pulse'){
        points.forEach(([x,y],i)=>{
          const lit=done.has(i), color=lit?mint:'#dc86ff'
          const n=lit?13:round(6+sin(time*4-i)*3)
          box(x-12,24,24,100,ink)
          for(let j=0;j<14;j++)box(x-10,117-j*7,20,5,j<=n?color:'#302f54')
          disc(x,y,11,lit?'#10463f':'#4f286e')
          star(x,y,lit?5:7,color)
          if(!lit)ring(x,y,15)
        })
        return
      }
      const frost=stage==='frost'
      if(frost){
        // Cracks spread into each segment after its lock is broken.
        for(let i=0;i<6;i++){
          const angle=i*tau/6-Math.PI/2, dir=cos(angle), rise=sin(angle)
          const shattered=done.has(Math.floor(i/2))
          ctx.fillStyle=shattered?'#141b50':'#4170a9'
          ctx.beginPath()
          ctx.moveTo(96,71)
          ctx.lineTo(96+dir*48,71+rise*48)
          ctx.lineTo(96+cos(angle+tau/6)*48,71+sin(angle+tau/6)*48)
          ctx.closePath();ctx.fill()
          let lastX=96,lastY=71
          for(let j=1;j<=5;j++){
            const k=shattered?(j%2?5:-4):0
            const x=96+dir*j*10+rise*k,y=71+rise*j*10-dir*k
            line(lastX,lastY,x,y,shattered?2:1,shattered?'#ecfeff':ice)
            lastX=x;lastY=y
          }
        }
      }
      glow(96,75,58,frost?'#4ee9ff8f':'#bf47f6c7')
      for(let i=0;i<3;i++){
        const [x,y]=points[i],[a,b]=points[(i+1)%3]
        if(frost)continue
        line(x,y,a,b,4,'#4a4f98')
        line(x,y,a,b,1,done.has(i)?mint:'#8f9cff')
        const p=(time*.5)%1
        star(x+(a-x)*p,y+(b-y)*p,2,'#fcf5ff')
      }
      if(frost){
        for(let i=0;i<6;i++){
          const a=i*tau/6+time*.4
          const x=96+cos(a)*22,y=75+sin(a)*22
          line(96,75,x,y,3,ice)
          star(x,y,4,'#edffff')
        }
        sprite(nug,blue,96,75,2)
      }else{
        for(let i=0;i<3;i++){
          const a=i*tau/3+time*3
          disc(96+cos(a)*17,75+sin(a)*17,3,ice)
        }
        star(96,75,10+sin(time*3)*2,cream)
      }
      points.forEach(([x,y],i)=>{
        const lit=done.has(i)
        disc(x,y,11,lit?'#0b6148':'#372b73')
        if(lit){
          line(x-5,y,x-1,y+4,3,mint);line(x-1,y+4,x+6,y-4,3,mint)
        }else{
          if(frost)sprite(nug,blue,x,y,1)
          else star(x,y,7,cream)
          ring(x,y,14)
        }
      })
    }
    function burst(x,y){
      hit=[x,y]
      flash=performance.now()/1000
      for(let i=0;i<18;i++){
        const a=i*tau/18, s=20+Math.random()*55
        particles.push({x,y,start:flash,dx:cos(a)*s,dy:sin(a)*s-40,c:[cream,stage==='grow'?ice:mint,gold][i%3]})
      }
    }
    function paint(ms){
      if(closed)return
      frame=requestAnimationFrame(paint)
      if(!scale || ms-last<24)return
      last=ms;time=ms/1000
      ctx.drawImage(bg,0,0)
      ctx.save()
      ctx.translate(canvas.width/2-96,canvas.height/2-73)
      for(let i=0;i<22;i++){
        const x=(i*89)%190+sin(time+i)*5
        const y=130-(time*(4+i%4)+i*37)%125
        box(x,y,1,1,night?'#75e4ff8f':'#ffeb90be')
      }
      if(['plant','grow','cut'].includes(stage))growRoom()
      else if(stage==='trim')trim()
      else if(stage==='pack')pack()
      else circuit()
      if(drag){
        if(stage==='plant')sprite(seedSprite,[ink,'#743434','#af5334','#ef8a31',gold,cream],drag.x,drag.y,3)
        else sprite(nug,night?blue:green,drag.x,drag.y,2)
      }
      while(trail.length&&time-trail[0].t>.14)trail.shift()
      for(let j=1;j<trail.length;j++){
        const a=trail[j-1],b=trail[j]
        line(a.x,a.y,b.x,b.y,3*j/trail.length,night?ice:cream)
      }
      const dt=time-flash
      if(dt>=0&&dt<.24){
        ctx.globalAlpha=1-dt/.24
        glow(...hit,22+dt*30,'#ffffffc0')
      }
      for(let i=particles.length-1;i>=0;i--){
        const p=particles[i],t=time-p.start
        if(t>=.52){particles.splice(i,1);continue}
        ctx.globalAlpha=max(0,1-t/.52)
        const x=p.x+p.dx*t,y=p.y+p.dy*t+t*t*95
        if(i%6===0&&(stage==='trim'||stage==='cut')){
          sprite(stage==='trim'?leaf:nug,stage==='trim'?leafColors:green,x,y,1)
        }else if(i%3===0&&night)star(x,y,3,ice)
        else box(x,y,2,2,p.c)
      }
      ctx.restore()
    }
    frame=requestAnimationFrame(paint)

    const available = i => !done.has(i) && (stage!=='pack'||(v.progress===3)===(i===3))
    function complete(i,release){
      if(closed || i<0 || !available(i) || (stage==='grow'&&!v.canTend))return
      const p=v.progress
      if(stage!=='grow')done.add(i)
      // The parent will refresh the view or mount the next stage.
      if(onComplete()===false || (stage==='pack'&&p===3&&v.full&&!closed)){
        done.delete(i)
        return
      }
      if(stage==='pack'&&i<3){
        const [x,y]=release||points[i]
        flights[i]={x,y,start:performance.now()/1000}
      }
      burst(...(release||points[i]))
      sound(430+p*80,.115,stage==='grow'?860:1120)
    }
    function position(e){
      const r=canvas.getBoundingClientRect()
      return [(e.clientX-r.left-r.width/2)*canvas.width/r.width+96,
              (e.clientY-r.top-r.height/2)*canvas.height/r.height+73]
    }
    function target(x,y){
      if(stage==='grow')return 0
      if(stage==='plant'&&hypot(x-96,y-72)<58)return 0
      if(stage==='pack'&&v.progress===3&&Math.abs(y-45)<25&&x>80&&x<184)return 3
      let index=-1, distance=22
      points.forEach(([a,b],i)=>{
        const d=hypot(x-a,y-b)
        if(available(i)&&d<distance){index=i;distance=d}
      })
      return index
    }
    let pointer=null, previous, previousStart
    canvas.onpointerdown=e=>{
      if(pointer!==null || e.button!==0 || closed)return
      pointer=e.pointerId
      canvas.setPointerCapture(pointer)
      trail.length=0
      previous=previousStart=position(e)
      const index=target(...previous)
      if(index<0)return
      if(stage==='plant'||stage==='pack'&&index<3){
        drag={index,x:previous[0],y:previous[1]}
      }else complete(index)
    }
    function swipe(e){
      if(e.pointerId!==pointer||closed)return
      const [x,y]=position(e)
      if(drag){
        drag.x=x;drag.y=y
      }else if(stage!=='grow'&&stage!=='plant'&&(stage!=='pack'||v.progress===3)){
        trail.push({x,y,t:performance.now()/1000})
        if(trail.length>24)trail.shift()
        // Interpolate fast flicks so dropped pointer events don't miss a target.
        const [ox,oy]=previous,n=max(1,Math.ceil(hypot(x-ox,y-oy)/7))
        for(let j=1;j<=n&&!closed;j++){
          const index=target(ox+(x-ox)*j/n,oy+(y-oy)*j/n)
          if(index>=0)complete(index)
        }
      }
      previous=[x,y]
    }
    canvas.onpointermove=swipe
    canvas.onpointerup=e=>{
      if(e.pointerId!==pointer)return
      swipe(e)
      if(drag){
        const [x,y]=position(e)
        const tapped=hypot(x-previousStart[0],y-previousStart[1])<14
        const dropped=stage==='plant'?hypot(x-96,y-104)<40:x>80&&x<184&&y>18&&y<142
        const i=drag.index
        drag=null
        if(tapped||dropped)complete(i,[x,y])
      }
      pointer=null
    }
    canvas.onpointercancel=canvas.onlostpointercapture=e=>{
      if(e.pointerId===pointer){pointer=null;drag=null}
    }
    canvas.onkeydown=e=>{
      if(e.key!=='Enter'&&e.key!==' ')return
      e.preventDefault()
      if(!e.repeat)complete(points.findIndex((_,i)=>available(i)))
    }
    function cleanup(){
      closed=true
      observer.disconnect()
      cancelAnimationFrame(frame)
      room.remove()
    }
    cleanup.update=update
    return cleanup
  }
  return {mount}
})()
