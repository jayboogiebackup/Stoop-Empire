'use strict'
// One pixel grid for the neighborhood, and a separate, high-res canvas for payouts.
function StreetMotion(root){
  const sky=root.querySelector('#sky'), walk=root.querySelector('#walk'), fx=root.querySelector('#fx')
  const g=walk.getContext('2d'), air=sky.getContext('2d'), f=fx.getContext('2d')
  const {sin,cos,round,random,PI}=Math
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let active=false,v,W,H,last=-100,pace=0,kick=0
  const particles=[]
  function size(){
    W=root.clientWidth
    H=root.clientHeight
    fx.width=W*2
    fx.height=H*2
    f.scale(2,2)
    walk.width=sky.width=192
    walk.height=round(192*walk.clientHeight/W)||70
    sky.height=round(192*sky.clientHeight/W)||142
  }
  new ResizeObserver(size).observe(root)
  size()
  function rect(ctx,x,y,w,h,color){
    ctx.fillStyle=color
    ctx.fillRect(round(x),round(y),w,h)
  }
  const r=(...args)=>rect(g,...args)
  // Joint positions are keyed separately for the legs, swinging arms and torso.
  function walker(x,ground,t,jacket,shadow,guard=false){
    const ink='#100c20', skin='#b35b3a',shoe='#efdcde'
    const step=sin(t), y=ground-23-round(Math.abs(step)*1.6)-round(kick*3)
    r(x-8,ground,17,2,'#08071799')
    for(let i of [-1,1]){
      const leg=round(i*step*4),lift=round(Math.max(0,i*cos(t)*3))
      const knee=x+leg*.5+i*2
      r(knee-2,y+15,5,6,ink)
      r(knee-1,y+16,3,4,'#403250')
      r(knee+leg*.5-2,ground-5-lift,4,5,ink)
      r(knee+leg*.5-2,ground-1-lift,6,2,shoe)
    }
    r(x-5,y+7,11,10,ink)
    r(x-4,y+8,9,7,shadow)
    r(x-1,y+8,6,7,jacket)
    r(x+2,y+9,1,4,'#fff29c')
    r(x+1,y+12,3,1,'#ffca40')
    r(x-4,y,10,8,ink)
    r(x-1,y+2,7,5,skin)
    r(x-2,y+4,2,2,'#e39057')
    r(x+5,y+4,2,2,'#ea8a51')
    r(x+1,y+4,5,1,ink)
    r(x+4,y+4,1,1,'#fff')
    r(x-3,y-2,8,3,ink)
    if(guard){
      r(x-3,y,8,2,'#64415a')
      r(x+1,y+3,6,2,'#171126')
      r(x+5,y+3,2,1,'#927fd6')
    }else{
      r(x-3,y-1,6,2,'#413354')
      r(x+2,y-1,2,2,'#ffbf3f')
      r(x-1,y+1,9,2,ink)
      r(x+3,y+2,5,1,shadow)
    }
    const hand=x-4+round(step*4)
    r(x-5,y+9,4,5,ink)
    r(hand-2,y+12,5,5,ink)
    r(hand-1,y+13,3,2,shadow)
    r(hand-1,y+15,3,1,skin)
    r(x-5,y+9,4,4,jacket)
  }
  function neighborhood(t){
    const ground=walk.height-30
    const end=v.tier===2
    const grad=g.createLinearGradient(0,0,0,ground)
    grad.addColorStop(0,'#100e1c')
    grad.addColorStop(.7,end?'#2e438c':'#683579')
    grad.addColorStop(1,end?'#50afd4':'#fd7375')
    r(0,0,192,ground,grad)
    for(let i=0;i<18;i++) r(i*37%192,2+i*13%16,1,1,sin(i+t*2)>.4?'#ffd485':'#765793')
    r(156,6,8,10,'#ffe2ab')
    r(155,8,10,6,'#ffe2ab')
    for(let layer=0;layer<2;layer++){
      const offset=round(pace*(layer+1))%240
      for(let i=0;i<20;i++){
        const x=(12*i-offset+240)%240-12
        const y=ground-4-((i*17+layer*9+v.rank)%13)-(layer?0:7)
        const color=layer?'#17122f':'#402557'
        r(x,y,11,ground-y,color)
        r(x+3,y-2,5,3,color)
        if(i%3===0)r(x+6,y-6,1,5,color)
        for(let yy=y+2;yy<ground-3;yy+=4){
          for(let xx=1;xx<10;xx+=3){
            const lit=(yy*17+i*13+xx*5)%9
            r(x+xx,yy,1,2,lit<2?'#ffb968':lit<4?'#995db3':'#31234a')
          }
        }
      }
    }
    for(let i=0;i<4;i++){
      const x=(i*60+240-round(pace*3)%240)%240-10
      r(x,ground-20,2,21,'#100e1c')
      r(x,ground-21,7,2,'#100e1c')
      r(x+3,ground-19,4,2,'#ffe69c')
      for(let j=0;j<4;j++)r(x+2-j,ground-17+j*4,6+2*j,4,'#ffbb581c')
    }
    r(0,ground-1,192,4,'#564672')
    r(0,ground+2,192,3,'#2a2243')
    r(0,ground+5,192,28,'#100e1c')
    const count=id=>v.items.find(it=>it.id===id).level
    if(count('runner'))walker(22,ground,t*12,'#51deac','#268376')
    if(count('grower'))walker(48,ground,t*8,'#97df5e','#436a3b')
    if(count('packer'))walker(70,ground,t*7,'#ffa1c9','#cb527c')
    if(count('guard'))walker(119,ground,t*6,'#746895','#483761',true)
    if(count('guard')>1)walker(141,ground,t*6+2,'#746895','#483761',true)
    walker(94,ground,t*8,end?'#cb92ff':'#ffcc4b',end?'#7647be':'#da6b24')
  }
  function evening(t){
    const h=sky.height
    air.clearRect(0,0,192,h)
    for(let i=0;i<22;i++){
      const x=(i*47+sin(t+i*4)*6+192)%192, y=h-(t*6+i*73)%h
      air.globalAlpha=.32+.31*sin(t*2+i)
      rect(air,x,y,1+i%2,1,'#ffdf82')
    }
    air.globalAlpha=1
    for(let i=0;i<4;i++){
      const x=(t*8+6*i)%240-20,y=12+i%3*3+sin(t+i)
      for(let j=-2;j<=2;j++)rect(air,x+j,y+sin(t*6+i)*Math.abs(j)*.65,1,1,'#180e34')
    }
  }
  function add(p){
    if(particles.length<140) particles.push({...p,start:performance.now()+(p.delay||0)})
  }
  function center(el){
    const a=el.getBoundingClientRect(),b=root.getBoundingClientRect()
    return [a.left+a.width/2-b.left,a.top+a.height/2-b.top]
  }
  function burst(x,y,n,type='star'){
    if(reduced)return
    for(let i=0;i<n;i++){
      const theta=random()*PI*2,vel=40+random()*170
      add({type,x,y,dx:vel*cos(theta),dy:vel*sin(theta)-110,duration:500+random()*370,angle:random()*PI*2})
    }
  }
  function sale(e,amount,label,combo){
    const [tx,ty]=center(root.querySelector('#cash'))
    const b=root.getBoundingClientRect()
    const x=e.clientX?e.clientX-b.left:W*.6,y=e.clientY?e.clientY-b.top:H*.52
    kick=1
    if(!reduced){
      burst(x,y,5)
      for(let i=0;i<2+combo;i++){
        add({type:i%2?'bill':'coin',x,y,tx,ty,dx:random()*180-90,dy:-random()*130-50,duration:430+random()*270,angle:random()*6})
      }
    }
    add({type:'text',x:Math.max(65,Math.min(W-65,x)),y:Math.max(100,y-30),label:'+'+label,duration:620})
  }
  function paint(now){
    f.clearRect(0,0,W,H)
    for(let i=particles.length-1;i>=0;i--){
      const p=particles[i],a=(now-p.start)/p.duration
      if(a>=1){particles.splice(i,1);continue}
      if(a<0)continue
      f.save()
      f.globalAlpha=Math.min(1,4*(1-a))
      if(p.type==='text'){
        f.font='32px logo'
        f.textAlign='center'
        f.lineWidth=5
        f.strokeStyle='#160f25'
        f.fillStyle='#74ffad'
        const y=p.y-(reduced?0:65*Math.sqrt(a))
        f.strokeText(p.label,p.x,y)
        f.fillText(p.label,p.x,y)
      }else{
        if(p.tx!==undefined){
          const u=a*a
          f.translate(p.x+(p.tx-p.x)*u+p.dx*sin(a*PI),p.y+(p.ty-p.y)*u+p.dy*sin(a*PI))
        }else f.translate(p.x+p.dx*a,p.y+p.dy*a+230*a*a)
        f.rotate(p.angle+a*5)
        if(p.type==='bill'){
          f.scale(1,.35+.65*Math.abs(sin(a*6+p.angle)))
          rect(f,-14,-8,28,16,'#106141')
          rect(f,-12,-6,24,12,'#a7ff9f')
          rect(f,-10,-4,20,8,'#2bb278')
          rect(f,-3,-4,6,8,'#ceffc9')
        }else if(p.type==='coin'){
          f.scale(.3+Math.abs(sin(a*7)),1)
          rect(f,-6,-8,12,16,'#d77812')
          rect(f,-8,-6,16,12,'#ffca32')
          rect(f,-5,-6,9,11,'#ffde57')
          rect(f,-2,-4,3,8,'#fff69e')
        }else{
          rect(f,-5,-1,10,2,'#ffc947')
          rect(f,-1,-5,2,10,'#fffece')
        }
      }
      f.restore()
    }
  }
  let dirty=false
  function frame(now){
    if(active && !reduced && now-last>=40){
      pace+=(Math.min(80,now-last)/1000)*(5+kick*12)
      kick*=.86
      last=now
      neighborhood(now/1000)
      evening(now/1000)
    }
    if(particles.length||dirty){
      paint(now)
      dirty=particles.length>0
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  return {
    update(view,show){
      if(show && (!active || reduced && v.rank!==view.rank)) {
        v=view
        size()
        neighborhood(0)
      }
      v=view
      active=show
    },
    sale,
    upgrade(el){burst(...center(el),20)},
    pack(){burst(W*.55,H*.63,22,'coin')},
    win(){
      if(reduced)return
      for(let i=0;i<80;i++){
        add({delay:random()*680,type:i%3?'bill':'coin',x:random()*W,y:-20,dx:random()*200-100,dy:H+random()*140,duration:1300+random()*1300,angle:random()*6})
      }
    }
  }
}
