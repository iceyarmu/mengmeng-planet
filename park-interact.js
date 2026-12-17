import * as T from 'three'
import {ball,box,disc,group,paint} from './art.js'
import {recordParkFun,addBond,addDiaryEntry,recordTrip} from './world-save.js'

const {sin,cos,PI,hypot,abs,max,min}=Math
const colors=[0xff6584,0xffc745,0x45d1c6,0x66a3ff,0xc882ff,0xff965a]

function circusBallTexture(){
  const tex=paint(c=>{
    c.fillStyle='#fff6db'
    c.fillRect(0,0,512,512)
    const palette=['#ff5975','#2cc7d6','#ffbf36','#6e8ef5']
    for(let i=0;i<8;i++){
      c.fillStyle=palette[i%palette.length]
      c.fillRect(i*64,0,64,512)
    }
    c.fillStyle='#fffaf0'
    for(let y=64;y<512;y+=128){
      for(let x=32;x<512;x+=64){
        c.beginPath();c.arc(x,y,14,0,PI*2);c.fill()
      }
    }
  })
  tex.colorSpace=T.SRGBColorSpace
  return tex
}

export function createParkInteract({
  scene,world,park,bear,friends,floor,blockedWalk,
  sound,say,travelLiving,playerIndex,triggerConfetti
}){
  const root=group(scene)
  const balloonPool=[]
  const balloonGeo=new T.SphereGeometry(.32,14,12)
  const stringGeo=new T.CylinderGeometry(.012,.012,.75,5)
  const stringMat=new T.MeshBasicMaterial({color:0xfff7e2})
  const balloonMats=colors.map(c=>new T.MeshStandardMaterial({color:c,roughness:.25,metalness:.08}))
  for(let i=0;i<28;i++){
    const g=new T.Group()
    const b=new T.Mesh(balloonGeo,balloonMats[i%balloonMats.length])
    b.scale.set(1,1.18,1)
    const s=new T.Mesh(stringGeo,stringMat)
    s.position.y=-.65
    g.add(b,s)
    g.visible=false
    root.add(g)
    balloonPool.push({node:g,age:99,life:6,vx:0,vy:2.2,vz:0,phase:i*1.7})
  }

  // Steam puff pool for train whistle & splashes
  const steamGeo=new T.SphereGeometry(.26,10,8)
  const steamMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.78})
  const steamPool=Array.from({length:22},()=>{
    const m=new T.Mesh(steamGeo,steamMat)
    m.visible=false
    root.add(m)
    return {mesh:m,age:99,life:1.8,vx:0,vy:2,vz:0,grav:0}
  })

  // General colorful burst particle pool (petals, turbo sparks, water drops, fruit bounce!)
  const sparkGeo=new T.SphereGeometry(.12,8,6)
  const sparkPool=Array.from({length:36},()=>{
    const mat=new T.MeshBasicMaterial({color:0xffd858,transparent:true,opacity:1})
    const m=new T.Mesh(sparkGeo,mat)
    m.visible=false
    root.add(m)
    return {mesh:m,mat,age:99,life:1,vx:0,vy:0,vz:0,grav:10,size:1}
  })

  // Expanding water ripple pool for steerable Duck Boat!
  const rippleGeo=new T.TorusGeometry(.42,.035,6,22)
  const ripplePool=Array.from({length:12},()=>{
    const mat=new T.MeshBasicMaterial({color:0xe8fbff,transparent:true,opacity:.75,depthWrite:false})
    const m=new T.Mesh(rippleGeo,mat)
    m.rotation.x=PI/2
    m.visible=false
    root.add(m)
    return {mesh:m,mat,age:99,life:1.1}
  })

  // Falling 3D Golden Fruits pool (when shaking perimeter fruit trees!)
  const fruitPool=Array.from({length:9},()=>{
    const g=new T.Group()
    ball(g,0xffad29,0,0,0,.22)
    ball(g,0x49a64f,.06,.21,0,.1,.04,.06).rotation.z=.35
    g.visible=false
    root.add(g)
    return {node:g,age:99,life:3.2,vx:0,vy:0,vz:0}
  })

  function spawnSparks(origin,colorList,count=8,{speed=3.5,up=4.2,grav=11,size=1,life=.9}={}){
    let n=0
    for(const p of sparkPool){
      if(n>=count)break
      if(p.age<p.life)continue
      p.age=0;p.life=life*(.75+Math.random()*.45)
      p.mesh.position.set(origin.x+(Math.random()-.5)*.35,origin.y+.3,origin.z+(Math.random()-.5)*.35)
      const a=Math.random()*PI*2
      const sp=speed*(.45+Math.random()*.75)
      p.vx=cos(a)*sp;p.vz=sin(a)*sp;p.vy=up*(.6+Math.random()*.6)
      p.grav=grav;p.size=size*(.7+Math.random()*.55)
      p.mat.color.setHex(colorList[n%colorList.length])
      p.mat.opacity=1
      p.mesh.visible=true
      n++
    }
  }

  function spawnRipple(x,z){
    const r=ripplePool.find(item=>item.age>=item.life)
    if(!r)return
    r.age=0;r.life=1.15
    r.mesh.position.set(x,.16,z)
    r.mesh.scale.setScalar(.7)
    r.mat.opacity=.78
    r.mesh.visible=true
  }

  // ===== Wearable & Handheld 3D Props on Player Plushie! =====
  // 1) Wearable 3D Rainbow Flower Crown on head!
  const flowerCrown=group(bear.head,0,.44,0)
  for(let i=0;i<8;i++){
    const a=i*PI*2/8
    const fl=group(flowerCrown,cos(a)*.46,0,sin(a)*.46)
    ball(fl,colors[i%colors.length],0,0,0,.11,.08,.11)
    ball(fl,0xfff6c2,0,.04,0,.045)
  }
  flowerCrown.visible=false

  // 2) Tethered Floating Helium Balloon bobbing cheerfully beside player!
  const handBalloon=group(bear.root,.58,1.55,.2)
  const hbSphere=new T.Mesh(balloonGeo,balloonMats[0])
  hbSphere.scale.set(.82,.98,.82)
  hbSphere.position.y=.92
  const hbString=new T.Mesh(new T.CylinderGeometry(.012,.012,.92,5),stringMat)
  hbString.position.y=.46
  handBalloon.add(hbSphere,hbString)
  handBalloon.visible=false
  let handBalloonColor=0

  // 3) High-Altitude Colorful 3D Striped Parachute (auto-deploys when jumping from hot-air balloon!)
  const parachute=group(bear.root,0,2.25,0)
  const canopy=group(parachute,0,.95,0)
  for(let i=0;i<8;i++){
    const slice=new T.Mesh(
      new T.SphereGeometry(1.42,10,8,i*PI/4,PI/4,0,PI*.48),
      new T.MeshStandardMaterial({color:i%2?0xfff6de:colors[i%colors.length],side:T.DoubleSide,roughness:.5})
    )
    canopy.add(slice)
  }
  for(let i=0;i<4;i++){
    const a=i*PI/2+PI/4
    const cord=new T.Mesh(new T.CylinderGeometry(.014,.014,1.35,5),stringMat)
    cord.position.set(cos(a)*.55,.55,sin(a)*.55)
    cord.rotation.set(sin(a)*.42,0,-cos(a)*.42)
    parachute.add(cord)
  }
  parachute.visible=false

  // ===== 1. Carnival Balloon & Cotton-Candy Cart (-3.8, 7.6) =====
  const cart=group(world,-3.8,0,7.6)
  cart.rotation.y=.35
  box(cart,0xff6b84,0,.58,0,1.45,.82,1.02,.1)
  box(cart,0xfff3d4,0,1.04,0,1.62,.14,1.16,.06)
  for(const s of [-1,1]){
    disc(cart,0x3a324d,s*.62,.28,.54,.28,.12).rotation.x=PI/2
    disc(cart,0xffc947,s*.62,.28,.61,.11,.04).rotation.x=PI/2
    disc(cart,0xfff3d4,s*.68,1.72,0,.045,1.45)
  }
  box(cart,0x19a99d,0,2.45,0,1.72,.22,1.26,.08)
  const candyCloud=ball(cart,0xff9ec4,-.34,1.38,0,.32,.28,.32)
  const cartBalloons=group(cart,.45,2.2,0)
  for(let i=0;i<5;i++){
    const a=i*PI*2/5
    ball(cartBalloons,colors[i],cos(a)*.26,.35+(i%2)*.18,sin(a)*.26,.22,.26,.22)
  }

  // ===== 2. Castle-Top Golden Confetti Cannon (0, 4.25, -8.45) =====
  const cannon=group(world,0,4.28,-8.45)
  disc(cannon,0x38314a,0,.14,0,.42,.24)
  const barrel=group(cannon,0,.32,0)
  barrel.rotation.x=-.55
  disc(barrel,0xffbd38,0,.42,0,.22,.92)
  disc(barrel,0xf55446,0,.88,0,.27,.14)

  // ===== 3. Carnival Music-Box Pedestal (4.6, 0, -8.8) =====
  const musicBox=group(world,4.6,0,-8.8)
  disc(musicBox,0x358dce,0,.45,0,.58,.9)
  disc(musicBox,0xffcf46,0,.95,0,.64,.14)
  const crank=group(musicBox,0,1.28,0)
  ball(crank,0xff7b91,0,0,0,.24,.24,.24)
  box(crank,0xffcf46,0,.22,0,.44,.08,.12,.02)
  const musicRing=new T.Mesh(
    new T.TorusGeometry(1.1,.06,8,32),
    new T.MeshBasicMaterial({color:0xffe478,transparent:true,opacity:.0,depthWrite:false})
  )
  musicRing.rotation.x=PI/2
  musicRing.position.y=.22
  musicBox.add(musicRing)
  let musicPulse=0,musicSongIdx=0

  // ===== 4. Flower-Crown Craft Basket near Sunny Meadow (3.8, 0, 7.2) =====
  const flowerBench=group(world,3.8,0,7.2)
  disc(flowerBench,0xc97b42,0,.3,0,.65,.58)
  disc(flowerBench,0xfff3d4,0,.62,0,.7,.08)
  for(let i=0;i<7;i++){
    const a=i*PI*2/7
    ball(flowerBench,colors[i%colors.length],cos(a)*.34,.75,sin(a)*.34,.14,.12,.14)
  }
  ball(flowerBench,0xffe478,0,.82,0,.16,.14,.16)

  // ===== 5. Toy Rainbow Soccer Goal on Central Plaza Edge (4.4, 0, .8) =====
  const goalPos=new T.Vector3(4.4,0,.8)
  const goalYaw=-.32
  const goalGroup=group(world,goalPos.x,0,goalPos.z)
  goalGroup.rotation.y=goalYaw
  for(const s of [-1,1]){
    disc(goalGroup,0xfff6de,s*1.42,1.15,0,.09,2.3)
    disc(goalGroup,0xfff6de,s*1.42,.88,-.95,.07,1.76)
    box(goalGroup,0x45d1c6,s*1.42,1.95,-.48,.12,.12,1.02,.03)
  }
  box(goalGroup,0xff6584,0,2.28,0,3.02,.18,.18,.06)
  // Translucent rainbow net back
  const netMat=new T.MeshBasicMaterial({color:0xfff9e6,transparent:true,opacity:.32,side:T.DoubleSide,wireframe:true})
  const netBack=new T.Mesh(new T.PlaneGeometry(2.8,2.1,10,7),netMat)
  netBack.position.set(0,1.1,-.95)
  goalGroup.add(netBack)
  let goalCount=0,goalCooldown=0

  // ===== 6. Giant Kickable Circus Ball in Central Plaza (3.2, 4.2) =====
  const ballR=.64
  const plazaBallMesh=new T.Mesh(
    new T.SphereGeometry(ballR,22,16),
    new T.MeshStandardMaterial({map:circusBallTexture(),roughness:.35})
  )
  plazaBallMesh.castShadow=plazaBallMesh.receiveShadow=true
  plazaBallMesh.position.set(3.2,ballR+.08,4.2)
  root.add(plazaBallMesh)
  const pBall={mesh:plazaBallMesh,vx:0,vy:0,vz:0,cd:0}
  const rollAxis=new T.Vector3()

  // Floating subtle markers over stationary park toys
  const spots=[
    {id:'balloonCart',x:-3.8,z:7.6,y:0,r:2.65,prompt:'领棉花糖与牵气球'},
    {id:'flowerBench',x:3.8,z:7.2,y:0,r:2.55,prompt:'编戴游乐场鲜花环'},
    {id:'cannon',x:0,z:-8.6,y:4.25,r:2.6,prompt:'发射城堡礼花炮'},
    {id:'musicBox',x:4.6,z:-8.8,y:0,r:2.55,prompt:'摇响游乐场八音盒'}
  ]
  const gemGeo=new T.OctahedronGeometry(.2,0)
  const spotGems=spots.map(s=>{
    const m=new T.Mesh(gemGeo,new T.MeshBasicMaterial({color:0xffe066}))
    m.position.set(s.x,s.y+(s.id==='cannon'?1.55:s.id==='flowerBench'?1.75:2.95),s.z)
    root.add(m)
    return {spot:s,mesh:m,baseY:m.position.y}
  })

  function releaseBalloons(origin,count=6){
    let n=0
    for(const b of balloonPool){
      if(n>=count)break
      if(b.age<b.life)continue
      b.age=0
      b.life=5+Math.random()*2.5
      const a=Math.random()*PI*2
      b.node.position.set(origin.x+cos(a)*.65,origin.y+1.2+Math.random()*.5,origin.z+sin(a)*.65)
      b.vx=cos(a)*(.6+Math.random()*.8)
      b.vy=2.2+Math.random()*1.4
      b.vz=sin(a)*(.6+Math.random()*.8)
      b.node.visible=true
      n++
    }
  }

  function puffSteam(origin,count=5){
    let n=0
    for(const s of steamPool){
      if(n>=count)break
      if(s.age<s.life)continue
      s.age=0
      s.life=1.2+Math.random()*.7
      s.mesh.position.set(origin.x+(Math.random()-.5)*.3,origin.y+2.3,origin.z+(Math.random()-.5)*.3)
      s.vx=(Math.random()-.5)*.9
      s.vy=2.2+Math.random()*1.2
      s.vz=(Math.random()-.5)*.9
      s.grav=0
      s.mesh.scale.setScalar(.55)
      s.mesh.visible=true
      n++
    }
  }

  function dropFruitsFromTree(tx,tz){
    let n=0
    for(const f of fruitPool){
      if(n>=3)break
      if(f.age<f.life)continue
      f.age=0;f.life=3.2
      const a=Math.random()*PI*2
      f.node.position.set(tx+cos(a)*.85,2.7+Math.random()*.5,tz+sin(a)*.85)
      f.vx=cos(a)*(1.3+Math.random()*1.2)
      f.vz=sin(a)*(1.3+Math.random()*1.2)
      f.vy=1.8+Math.random()*1.4
      f.node.visible=true
      n++
    }
  }

  function nearestSpot(pos){
    let best=null,bestD=Infinity
    for(const s of spots){
      if(abs(pos.y-s.y)>1.8)continue
      const d=hypot(pos.x-s.x,pos.z-s.z)
      if(d<s.r&&d<bestD){bestD=d;best=s}
    }
    if(best)return best
    // Also detect any of the 50 perimeter fruit trees!
    if(pos.y<1.5&&hypot(pos.x,pos.z)>19.5){
      let bestTree=null,td=2.9
      for(const [tx,tz] of park.trees){
        const d=hypot(pos.x-tx,pos.z-tz)
        if(d<td){td=d;bestTree={id:'fruitTree',x:tx,z:tz,y:0,prompt:'摇晃果树摘金果子'}}
      }
      if(bestTree)return bestTree
    }
    return null
  }

  const MUSIC_MELODIES=[
    ['游乐场华尔兹',[523,659,784,1046,880,784,659,523]],
    ['旋转木马圆舞曲',[659,784,880,1046,988,880,784,659]],
    ['小星星进行曲',[523,523,784,784,880,880,784,698]]
  ]

  let eatUntil=0
  function triggerSpot(spot,time){
    if(!spot)return false
    if(spot.id==='balloonCart'){
      releaseBalloons(new T.Vector3(-3.8,1.5,7.6),7)
      // Give player a tethered floating helium balloon + sweet cotton candy bite!
      handBalloon.visible=true
      handBalloonColor=(handBalloonColor+1)%balloonMats.length
      hbSphere.material=balloonMats[handBalloonColor]
      eatUntil=time+1.8
      spawnSparks(bear.root.position,[0xff9ec4,0xffe482,0xffffff],10,{speed:2.5,up:3.4})
      sound(660);setTimeout(()=>sound(880),120)
      const isNew=recordParkFun('balloonCart')
      if(isNew)addDiaryEntry({icon:'🎈',actorId:playerIndex,text:'在游乐场气球车领了一支甜丝丝粉色棉花糖，还牵着五彩气球逛游乐场！'})
      recordTrip('park','领棉花糖与牵气球')
      say('🍭 尝了一口云朵粉色棉花糖，手上还牵上了彩色氦气球 🎈',3.6)
      travelLiving.cheer(bear,'棉花糖软绵绵的，气球飘在头顶好开心 🎈',{mood:'happy',voice:'happy',fx:'♥',duration:3.0})
      return true
    }
    if(spot.id==='flowerBench'){
      flowerCrown.visible=!flowerCrown.visible
      spawnSparks(bear.root.position,colors,14,{speed:2.8,up:3.8})
      sound(587);setTimeout(()=>sound(784),100);setTimeout(()=>sound(1046),200)
      if(flowerCrown.visible){
        const isNew=recordParkFun('flowerCrown')
        if(isNew)addDiaryEntry({icon:'🌸',actorId:playerIndex,text:'在游乐场花篮边编了一顶七彩小花环戴在头上，伙伴们都夸好看！'})
        recordTrip('park','编戴鲜花环')
        say('🌸 编好了一顶七彩鲜花环戴在头上！再按一次可摘下 ✨',3.4)
        const pal=friends.find(f=>f.following)?.actor??bear
        travelLiving.cheer(pal,'哇！戴上鲜花环超级可爱呀 🌸♥',{mood:'happy',voice:'happy',fx:'♥',duration:3.0})
      }else{
        say('🌸 轻轻摘下了小花环放回花篮里~',2.4)
      }
      return true
    }
    if(spot.id==='fruitTree'){
      dropFruitsFromTree(spot.x,spot.z)
      eatUntil=time+1.9
      spawnSparks(new T.Vector3(spot.x,2.6,spot.z),[0xffad29,0x67c348,0xffe478],12,{speed:2.6,up:3.2})
      sound(440);setTimeout(()=>sound(659),110);setTimeout(()=>sound(880),220)
      const isNew=recordParkFun('fruitTree')
      if(isNew)addDiaryEntry({icon:'🍊',actorId:playerIndex,text:'晃了晃游乐场外圈的果树，接住甜甜的金橘子和伙伴们一起分着吃！'})
      recordTrip('park','摇晃果树摘果子')
      say('🍊 哗啦啦摇下三颗金灿灿的小果子！咔哧咬一口超甜 ✨',3.4)
      const pal=friends.find(f=>f.following)?.actor??bear
      travelLiving.cheer(pal,'哇掉金橘子啦！分我一颗嘛 🍊',{mood:'happy',voice:'giggle',fx:'✨',duration:3.0})
      return true
    }
    if(spot.id==='cannon'){
      barrel.scale.set(1.22,.82,1.22)
      releaseBalloons(new T.Vector3(0,4.8,-8.5),8)
      spawnSparks(new T.Vector3(0,5.2,-8.5),colors,16,{speed:4.8,up:6.5})
      triggerConfetti?.()
      sound(523);setTimeout(()=>sound(784),110);setTimeout(()=>sound(1046),220)
      const isNew=recordParkFun('cannon')
      if(isNew)addDiaryEntry({icon:'🎆',actorId:playerIndex,text:'爬上玩具城堡顶，打响了五彩礼花大炮！'})
      recordTrip('park','城堡礼花大炮')
      say('砰——！城堡礼花大炮全园绽放，伙伴们都在欢呼 🎆',3.8)
      const pal=friends.find(f=>f.following)?.actor??bear
      travelLiving.cheer(pal,'砰砰砰！城堡礼花太壮观啦 🎆',{mood:'happy',voice:'cheer',fx:'✨',duration:3.2})
      return true
    }
    if(spot.id==='musicBox'){
      musicPulse=1
      const [mName,notes]=MUSIC_MELODIES[musicSongIdx++%MUSIC_MELODIES.length]
      notes.forEach((hz,i)=>setTimeout(()=>sound(hz),i*130))
      spawnSparks(new T.Vector3(4.6,1.2,-8.8),colors,12,{speed:2.8,up:4.0})
      const isNew=recordParkFun('musicBox')
      if(isNew)addDiaryEntry({icon:'🎵',actorId:playerIndex,text:'在游乐场摇响了八音盒，和伙伴们一起跟着旋律转圈！'})
      recordTrip('park','游乐场八音盒')
      say('叮咚叮咚~八音盒奏响《'+mName+'》 🎵',3.6)
      friends.filter(f=>f.following).slice(0,3).forEach(f=>{
        travelLiving.cheer(f.actor,'这首《'+mName+'》超轻快，转圈圈啦 🎶',{mood:'happy',voice:'giggle',fx:'♪',duration:3.2})
      })
      return true
    }
    return false
  }

  // Ride-specific fun actions (hotkey F or #funBtn)!
  function triggerRideFun(ride){
    const pos=bear.root.position
    if(ride?.id===0){
      park.sparkleWheel?.()
      releaseBalloons(pos,6)
      sound(784);setTimeout(()=>sound(1046),130);setTimeout(()=>sound(1318),260)
      recordParkFun('wheelBell')
      say('🔔 叮铃——敲响摩天轮许愿铃，整圈彩灯亮晶晶闪烁起来 ✨',3.2)
      const pal=friends.find(f=>f.following)?.actor??bear
      travelLiving.cheer(pal,'哇！摩天轮彩灯全亮啦，许个心愿吧 ✨',{mood:'happy',voice:'happy',fx:'✨',duration:3.0})
      return {}
    }
    if(ride?.id===1){
      park.boostCarousel?.()
      spawnSparks(pos,colors,12,{speed:3.2,up:3.8})
      ;[523,659,784,1046].forEach((hz,i)=>setTimeout(()=>sound(hz),i*95))
      recordParkFun('carouselBoost')
      say('🎠 旋转木马奏响圆舞曲，小马欢快地加速跃起啦 🎶',3.0)
      travelLiving.cheer(bear,'驾驾！小马飞起来咯 🎠✨',{mood:'happy',voice:'giggle',fx:'♪',duration:2.8})
      return {}
    }
    if(ride?.id===2){
      puffSteam(park.train[0].position,7)
      sound(330);setTimeout(()=>sound(440),160)
      recordParkFun('trainWhistle')
      say('呜——呜——！蒸汽小火车拉响汽笛，喷出软绵绵白烟 🚂',2.8)
      travelLiving.cheer(bear,'呜呜——下一站，糖果城堡！ 🚂',{mood:'happy',voice:'cheer',fx:'♪',duration:2.6})
      return {}
    }
    if(ride?.id===3){
      sound(540);setTimeout(()=>sound(740),85);setTimeout(()=>sound(988),170)
      spawnSparks(park.car.position,[0xffd858,0xff6b54,0xffffff],12,{speed:4.2,up:3.5})
      recordParkFun('carHorn')
      say('🔥 嘀嘀——涡轮加速开启！金星尾焰全速冲刺 🏎️💨',2.6)
      return {turbo:2.2}
    }
    if(ride?.id===6){
      releaseBalloons(pos,5)
      spawnSparks(new T.Vector3(pos.x,pos.y+1.8,pos.z),[0xffa834,0xffe478],10,{speed:2.0,up:3.4})
      sound(460);setTimeout(()=>sound(680),120)
      recordParkFun('balloonBurner')
      say('🔥 呼呼喷火加速升空！在高空跳出还能自动撑开彩色降落伞哦 🪂',3.2)
      return {burnerBoost:1.5}
    }
    if(ride?.id===8){
      const bp=new T.Vector3()
      park.boat.getWorldPosition(bp)
      spawnRipple(bp.x,bp.z)
      spawnSparks(bp,[0x7ce8ff,0xffffff,0x4ec8f0],12,{speed:2.8,up:4.0})
      sound(580);setTimeout(()=>sound(460),110);setTimeout(()=>sound(620),210)
      recordParkFun('duckQuack')
      say('🦆 嘎嘎——！小黄鸭船喷出亮晶晶水花（WASD 可自由划船转向哦）💦',3.2)
      travelLiving.cheer(bear,'嘎嘎嘎！水花溅起来好凉快 🦆💦',{mood:'happy',voice:'giggle',fx:'✨',duration:2.6})
      return {}
    }
    releaseBalloons(pos,ride?6:4)
    sound(740);setTimeout(()=>sound(988),110)
    recordParkFun('balloonJoy')
    const pal=friends.find(f=>f.following)?.actor??bear
    say(ride?'放飞庆祝气球，一起大声欢呼吧 🎈✨':'噗噗~放飞彩色气球，游乐场更热闹啦 🎈',2.8)
    travelLiving.cheer(pal,'耶！气球和微风一起飞起来啦 🎈',{mood:'happy',voice:'happy',fx:'✨',duration:2.6})
    return {}
  }

  // Direct click on companions OR park toys to pet / interact!
  const ray=new T.Raycaster()
  const ndc=new T.Vector2()
  let lastPet=0
  function petAt(clientX,clientY,camera,time){
    if(time-lastPet<.45)return false
    ndc.set((clientX/innerWidth)*2-1,-(clientY/innerHeight)*2+1)
    ray.setFromCamera(ndc,camera)
    for(const f of friends){
      const hits=ray.intersectObject(f.actor.root,true)
      if(!hits.length||hits[0].distance>20)continue
      lastPet=time
      sound(660)
      const res=addBond(f.actor.index,2)
      const line=f.following?'嘻嘻，游乐场超好玩，再多陪我玩一会儿嘛 ♥':'找到我啦！快来和我一起玩游乐设施 ✨'
      travelLiving.cheer(f.actor,line,{mood:'happy',voice:'giggle',fx:'♥',duration:3.0})
      say('轻轻摸了摸'+f.name+(res.leveledUp?' ♥ 羁绊升级：'+res.title:' ♥'),2.6)
      return true
    }
    // Check direct tap on interactive toys (cart, music box, flower bench, cannon)
    const toyMeshes=[
      [cart,'balloonCart'],[flowerBench,'flowerBench'],[musicBox,'musicBox'],[cannon,'cannon']
    ]
    for(const [node,id] of toyMeshes){
      const hits=ray.intersectObject(node,true)
      if(!hits.length||hits[0].distance>22)continue
      lastPet=time
      const sp=spots.find(s=>s.id===id)
      if(sp)return triggerSpot(sp,time)
    }
    return false
  }

  function setParachute(on){
    parachute.visible=!!on
  }

  function bounceTrampoline(power=1){
    trampBounce=Math.max(trampBounce,power)
    spawnSparks(new T.Vector3(7,.7,5),colors,10,{speed:3.2,up:4.8})
  }

  function triggerStepNote(idx){
    const notes=[523.25,587.33,659.25,783.99]
    sound(notes[idx%notes.length])
    const blk=park.stepBlocks?.[idx]
    if(blk){
      blk.bounce=1
      spawnSparks(new T.Vector3(blk.x,blk.h,blk.z),[colors[idx%colors.length],0xfff7cc],6,{speed:2.0,up:2.6})
    }
  }

  let trampBounce=0,petalCd=0,rippleCd=0,turboSparkCd=0

  function update(dt,time,ride,opts={}){
    candyCloud.rotation.y=time*1.4
    cartBalloons.position.y=2.2+.12*sin(time*2.6)
    barrel.scale.lerp(new T.Vector3(1,1,1),min(1,dt*8))
    if(handBalloon.visible){
      handBalloon.position.y=1.45+.11*sin(time*3.2)
      handBalloon.rotation.z=.1*sin(time*2.2)
    }
    if(parachute.visible){
      parachute.rotation.z=sin(time*2.8)*.12
    }
    if(trampBounce>0){
      trampBounce=max(0,trampBounce-dt*3.2)
      const dip=sin(trampBounce*PI)
      park.trampolineMat.scale.set(1+dip*.09,1-dip*.24,1+dip*.09)
    }else if(park.trampolineMat){
      park.trampolineMat.scale.set(1,1,1)
    }
    // Animate castle musical step blocks bounce
    if(park.stepBlocks){
      for(const blk of park.stepBlocks){
        if(blk.bounce>0){
          blk.bounce=max(0,blk.bounce-dt*4.5)
          blk.mesh.position.y=blk.baseY-sin(blk.bounce*PI)*.14
        }else blk.mesh.position.y=blk.baseY
      }
    }
    // Race car turbo exhaust sparks!
    if(opts.turbo>0&&ride?.id===3){
      turboSparkCd-=dt
      if(turboSparkCd<=0){
        turboSparkCd=.06
        spawnSparks(park.car.position,[0xffd858,0xff6b54,0xfff7cc],3,{speed:2.2,up:2.0,life:.45})
      }
    }
    // Duck boat gentle water ripple trail!
    if(ride?.id===8){
      rippleCd-=dt
      if(rippleCd<=0){
        rippleCd=.32
        const bp=new T.Vector3()
        park.boat.getWorldPosition(bp)
        spawnRipple(bp.x,bp.z)
      }
    }
    // Meadow flower petal burst when walking through flowers!
    petalCd=max(0,petalCd-dt)
    if(!ride&&opts.walking&&petalCd<=0&&park.flowerSpots){
      const bx=bear.root.position.x,bz=bear.root.position.z
      for(const [fx,fz] of park.flowerSpots){
        if(hypot(bx-fx,bz-fz)<.95){
          petalCd=.42
          spawnSparks(new T.Vector3(fx,.25,fz),[0xff9ec4,0xfff6d8,0xffd858],6,{speed:1.9,up:2.6,grav:4.5,size:.85,life:.85})
          break
        }
      }
    }

    if(musicPulse>0){
      musicPulse=max(0,musicPulse-dt*.5)
      crank.rotation.y+=dt*8*musicPulse
      musicRing.material.opacity=.75*musicPulse
      musicRing.scale.setScalar(1+(1-musicPulse)*2.6)
    }else musicRing.material.opacity=0

    for(const g of spotGems){
      g.mesh.position.y=g.baseY+.18*sin(time*2.8+g.spot.x)
      g.mesh.rotation.y=time*2
    }

    // Update floating balloons
    for(const b of balloonPool){
      if(b.age>=b.life)continue
      b.age+=dt
      if(b.age>=b.life){b.node.visible=false;continue}
      b.node.position.x+=(b.vx+sin(time*2.4+b.phase)*.45)*dt
      b.node.position.y+=b.vy*dt
      b.node.position.z+=(b.vz+cos(time*2+b.phase)*.45)*dt
      const s=b.age>b.life-.6?max(.01,(b.life-b.age)/.6):min(1,b.age*4)
      b.node.scale.setScalar(s)
    }

    // Update train steam puffs
    for(const s of steamPool){
      if(s.age>=s.life)continue
      s.age+=dt
      if(s.age>=s.life){s.mesh.visible=false;continue}
      s.mesh.position.x+=s.vx*dt
      s.mesh.position.y+=s.vy*dt
      s.mesh.position.z+=s.vz*dt
      s.mesh.scale.setScalar(.5+s.age*1.2)
    }

    // Update spark/petal/water particles
    for(const p of sparkPool){
      if(p.age>=p.life)continue
      p.age+=dt
      if(p.age>=p.life){p.mesh.visible=false;continue}
      p.vy-=p.grav*dt
      p.mesh.position.x+=p.vx*dt
      p.mesh.position.y+=p.vy*dt
      p.mesh.position.z+=p.vz*dt
      const f=1-p.age/p.life
      p.mesh.scale.setScalar(p.size*(.35+f*.85))
      p.mat.opacity=min(1,f*1.4)
    }

    // Update water ripples
    for(const r of ripplePool){
      if(r.age>=r.life)continue
      r.age+=dt
      if(r.age>=r.life){r.mesh.visible=false;continue}
      const f=r.age/r.life
      r.mesh.scale.setScalar(.7+f*2.2)
      r.mat.opacity=.72*(1-f)
    }

    // Update falling golden tree fruits!
    for(const f of fruitPool){
      if(f.age>=f.life)continue
      f.age+=dt
      if(f.age>=f.life){f.node.visible=false;continue}
      f.vy-=16*dt
      f.node.position.x+=f.vx*dt
      f.node.position.z+=f.vz*dt
      f.node.position.y+=f.vy*dt
      const gh=floor(f.node.position.x,f.node.position.z)+.22
      if(f.node.position.y<gh){
        f.node.position.y=gh
        f.vy=abs(f.vy)>1.4?-f.vy*.55:0
        f.vx*=.8;f.vz*=.8
      }
      f.node.rotation.z+=dt*4
      if(f.age>f.life-.5)f.node.scale.setScalar(max(.01,(f.life-f.age)/.5))
      else f.node.scale.setScalar(1)
    }

    // Giant Plaza Circus Ball physics + Rainbow Goal Scoring!
    pBall.cd=max(0,pBall.cd-dt)
    goalCooldown=max(0,goalCooldown-dt)
    const bp=pBall.mesh.position
    const kicker=ride?.id===3?park.car.position:bear.root.position
    const hitR=ride?.id===3?1.55:1.08
    const dx=bp.x-kicker.x,dz=bp.z-kicker.z
    const dist=hypot(dx,dz)
    if(dist<hitR&&abs(bp.y-(kicker.y+.55))<1.35&&pBall.cd<=0){
      const nx=dist>.01?dx/dist:sin(bear.root.rotation.y)
      const nz=dist>.01?dz/dist:cos(bear.root.rotation.y)
      const power=ride?.id===3?12.8:8.6
      pBall.vx=nx*power
      pBall.vz=nz*power
      pBall.vy=4.8
      pBall.cd=.22
      sound(340)
      if(recordParkFun('plazaBall')){
        addDiaryEntry({icon:'⚽',actorId:playerIndex,text:'在游乐场广场把巨型彩色弹力球踢得满场飞奔！'})
        say('砰——！踢飞了游乐场巨型彩球，试着把它踢进旁边的彩虹球门吧 ⚽',3.6)
      }
    }
    pBall.vy-=18*dt
    pBall.vx*=Math.exp(-.85*dt)
    pBall.vz*=Math.exp(-.85*dt)
    const nx=bp.x+pBall.vx*dt,nz=bp.z+pBall.vz*dt
    if(hypot(nx,nz)>21.5||blockedWalk(nx,nz,bp.y)){
      pBall.vx*=-.75;pBall.vz*=-.75
    }else{bp.x=nx;bp.z=nz}
    bp.y+=pBall.vy*dt
    const h=floor(bp.x,bp.z)+ballR
    if(bp.y<h){
      bp.y=h
      if(abs(pBall.vy)>1.6){pBall.vy=-pBall.vy*.65;sound(260)}
      else pBall.vy=0
    }
    const spd=hypot(pBall.vx,pBall.vz)
    if(spd>.06){
      rollAxis.set(pBall.vz/spd,0,-pBall.vx/spd)
      pBall.mesh.rotateOnWorldAxis(rollAxis,(spd*dt)/ballR)
    }

    // Check Rainbow Goal detection (transform ball into goal local coordinates!)
    if(goalCooldown<=0){
      const gx=bp.x-goalPos.x,gz=bp.z-goalPos.z
      const lx=gx*cos(-goalYaw)-gz*sin(-goalYaw)
      const lz=gx*sin(-goalYaw)+gz*cos(-goalYaw)
      if(abs(lx)<1.25&&lz>-.95&&lz<.22&&bp.y<2.3){
        goalCooldown=2.4
        goalCount++
        triggerConfetti?.()
        releaseBalloons(goalPos,6)
        spawnSparks(goalPos,colors,18,{speed:4.8,up:6.2})
        ;[523,659,784,1046].forEach((hz,i)=>setTimeout(()=>sound(hz),i*90))
        if(recordParkFun('soccerGoal')){
          addDiaryEntry({icon:'⚽',actorId:playerIndex,text:'把游乐场巨型彩球一脚射进了彩虹球门，全场欢呼礼花齐放！'})
        }
        say(`⚽ 球进啦！！第 ${goalCount} 记彩虹世界波，全园礼花欢呼 🎆`,3.6)
        const pal=friends.find(f=>f.following)?.actor??bear
        travelLiving.cheer(pal,'好球！！射得太准啦 ⚽🎉',{mood:'happy',voice:'cheer',fx:'✨',duration:3.2})
        pBall.vx*=-.35;pBall.vz*=-.35;pBall.vy=5.5
      }
    }
  }

  function reset(){
    pBall.mesh.position.set(3.2,ballR+.08,4.2)
    pBall.vx=pBall.vy=pBall.vz=0
    parachute.visible=false
  }

  return {
    nearestSpot,triggerSpot,triggerRideFun,petAt,update,reset,
    setParachute,bounceTrampoline,triggerStepNote,
    isEating:t=>t<eatUntil
  }
}
