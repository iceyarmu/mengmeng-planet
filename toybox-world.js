import * as T from 'three'
import {group as G,box as B,ball as O,disc as D,paint} from './art.js'

const {sin,cos,abs,PI,max,min,hypot}=Math
const clamp=T.MathUtils.clamp

const glowMat=(color,opacity=1)=>new T.MeshBasicMaterial({
  color,transparent:opacity<1,opacity,depthWrite:opacity===1
})

function makePanel(parent,x,y,z,w,h,draw,rotY=0,rotX=0,transparent=false){
  const map=paint(draw)
  const mesh=new T.Mesh(
    new T.PlaneGeometry(w,h),
    new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent,depthWrite:!transparent})
  )
  mesh.position.set(x,y,z)
  mesh.rotation.set(rotX,rotY,0)
  parent.add(mesh)
  return {mesh,map}
}

// Custom adorable 3D Fluffy Bunny Playable Partner (小兔子 · 跳跳 — Super Jump!)
export function buildBunnyActor(parent){
  const root=G(parent)
  const pivot=G(root,0,.68,0)
  const body=G(pivot)
  // Soft cream-white bunny plush body & mint overalls
  O(body,0xfff7ee,0,0,0,.38,.44,.32)
  O(body,0x7ce0b8,0,-.06,0,.4,.3,.34)
  // Fluffy cotton puff tail
  O(body,0xffffff,0,-.14,-.34,.18)
  // Head & tall floppy bunny ears!
  const head=G(body,0,.62,.02)
  O(head,0xfff7ee,0,0,0,.42,.38,.38)
  const ears=[]
  for(const s of [-1,1]){
    const ear=G(head,s*.18,.34,-.02)
    O(ear,0xfff7ee,0,.38,0,.13,.42,.09)
    O(ear,0xffa8bf,0,.38,.05,.07,.32,.04)
    ear.rotation.z=-s*.14
    ears.push(ear)
    O(head,0x241a24,s*.15,.04,.34,.058,.07,.035)
    O(head,0xffffff,s*.15-.015,.065,.37,.02)
    O(head,0xff9cb2,s*.24,-.04,.28,.06,.03,.02)
  }
  O(head,0xff7f9c,0,-.05,.38,.055,.04,.03)
  const legs=[],arms=[]
  for(const s of [-1,1]){
    const leg=G(pivot,s*.17,-.36,0)
    O(leg,0xfff7ee,0,-.16,.05,.14,.2,.24)
    legs.push(leg)
    const arm=G(body,s*.35,.16,0)
    O(arm,0xfff7ee,0,-.18,0,.1,.22,.1)
    arms.push(arm)
  }
  let stride=0
  function animate(t,dt,moving,air,dizzy=false,action=''){
    if(moving)stride+=dt*14
    const sw=moving?sin(stride):0
    pivot.position.y=.68+abs(sw)*.07
    body.rotation.z=sw*.08
    head.rotation.y=sin(t*1.8)*.15*(moving?0:1)
    for(let i=0;i<2;i++){
      const s=i*2-1
      ears[i].rotation.x=air?-.55:sin(t*4+i)*.12-abs(sw)*.22
      legs[i].rotation.x=air?-.5:sw*s*.75
      arms[i].rotation.z=s*(air?1.5:action==='wave'&&i===1?2.1+.4*sin(t*12):.24)
      arms[i].rotation.x=-sw*s*.6
    }
  }
  return {root,pivot,body,animate}
}

export function buildToyboxWorld(scene){
  const solids=[]
  const hooks=[]
  const carryBlocks=[]
  const blockSlots=[]
  const bowlingPins=[]
  const skyRings=[]
  const gears=[]
  const fasteners=[]

  function addSolid(x,z,w,d,h,low=0,tag=''){
    const box=new T.Box3(
      new T.Vector3(x-w/2,low,z-d/2),
      new T.Vector3(x+w/2,h,z+d/2)
    )
    box.tag=tag
    solids.push(box)
    return box
  }

  // ===== Atmosphere & Playroom Lighting =====
  const roomBg=new T.Color(0x28274a)
  const festBg=new T.Color(0x463a6b)
  scene.background=roomBg.clone()
  scene.fog=new T.FogExp2(0x2d2b52,.0088)

  const hemi=new T.HemisphereLight(0xfff1d6,0xc9a8db,1.5)
  scene.add(hemi)

  const sun=new T.DirectionalLight(0xfff4d9,1.65)
  sun.position.set(16,34,16)
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-32,right:32,top:30,bottom:-30,far:94})
  sun.shadow.normalBias=.03
  sun.shadow.bias=-.0002
  scene.add(sun)

  const toyLight=new T.PointLight(0xffd782,120,34,1.4)
  toyLight.position.set(4,9,18)
  scene.add(toyLight)

  const bossLight=new T.PointLight(0xffb56e,130,36,1.35)
  bossLight.position.set(-9,14,-19)
  scene.add(bossLight)

  // ===== Giant Toyroom Floor & Painted Toybox Walls (54 x 52) =====
  for(let i=0;i<26;i++){
    B(scene,[0xd9a873,0xd09e68,0xe0b17e][i%3],0,-.12,i*2-25,54,.24,1.98,.01).castShadow=false
  }
  // Playroom alphabet rug
  makePanel(scene,0,.02,19.5,16,8,c=>{
    c.fillStyle='#ffe7a8';c.fillRect(0,0,512,512)
    const cols=['#ff8c9e','#7cd6e8','#9be8a8','#ffd46b']
    for(let i=0;i<4;i++){
      c.fillStyle=cols[i];c.fillRect(24+i*116,40,104,432)
    }
    c.strokeStyle='#fffaf0';c.lineWidth=16;c.strokeRect(16,16,480,480)
    c.fillStyle='#ffffff';c.font='bold 96px sans-serif';c.textAlign='center'
    ;['A','B','C','D'].forEach((l,i)=>c.fillText(l,76+i*116,285))
  },0,-PI/2).mesh.receiveShadow=true

  const wallDefs=[
    [0,15,-26,54,30,0],
    [0,15,26,54,30,PI],
    [-27,15,0,52,30,PI/2],
    [27,15,0,52,30,-PI/2]
  ]
  for(const [x,y,z,w,h,ry] of wallDefs){
    const wg=G(scene,x,0,z)
    wg.rotation.y=ry
    B(wg,0x3a3d6b,0,y,-.22,w,h,.44,0).castShadow=false
    B(wg,0x585e96,0,3.2,.05,w,6.4,.16,0).castShadow=false
    B(wg,0xffd782,0,6.5,.14,w,.34,.28,.06).castShadow=false
  }

  // Cheerful Toy Pennant Banner Mural on Back Wall (z = -25.6)
  makePanel(scene,0,19.2,-25.6,38,9.5,c=>{
    const grad=c.createLinearGradient(0,0,0,512)
    grad.addColorStop(0,'#262b59');grad.addColorStop(1,'#4e4d8a')
    c.fillStyle=grad;c.fillRect(0,0,512,512)
    // Festive colorful bunting triangles
    const pCols=['#ff6b85','#ffd452','#64e0b8','#6ac4ff','#c48aff']
    for(let i=0;i<10;i++){
      c.fillStyle=pCols[i%5]
      c.beginPath();c.moveTo(i*52,80);c.lineTo(i*52+52,80);c.lineTo(i*52+26,210);c.closePath();c.fill()
    }
    c.fillStyle='#fff6d9';c.font='bold 72px sans-serif';c.textAlign='center'
    c.fillText('★ 玩具箱大作战 ★',256,360)
  })

  // ===== SPAWN PLAZA EASTER EGGS =====
  // 1) Wicker Laundry Basket at (-15.5, 0, 18.8) — Dive in to wear a Sock Hat!
  const basket=G(scene,-15.5,0,18.8)
  D(basket,0xc98d52,0,1.2,0,1.8,2.4)
  D(basket,0xffe4b8,0,2.35,0,1.9,.22)
  // Peeking colorful laundry inside
  O(basket,0xff82a3,-.4,2.45,.3,.55)
  O(basket,0x7ce4ff,.45,2.45,-.25,.52)
  addSolid(-15.5,18.8,3.4,3.4,2.45)

  // 2) Jack-in-the-Box at (6.5, 0, 20.5)
  const jackGroup=G(scene,6.5,0,20.5)
  B(jackGroup,0xe6495c,0,.95,0,2.1,1.9,2.1,.14)
  B(jackGroup,0xffe06b,0,.95,1.08,.75,.75,.08,.04)
  const jackClown=G(jackGroup,0,1.2,0)
  D(jackClown,0xffe478,0,.4,0,.22,1.2) // spring stem
  O(jackClown,0xfff3d9,0,1.25,0,.62)   // smiley head
  O(jackClown,0xf2485c,0,1.25,.58,.18) // red nose!
  const jackHat=new T.Mesh(new T.ConeGeometry(.48,.95,8),new T.MeshStandardMaterial({color:0x64b8ff}))
  jackHat.position.y=2.05
  jackClown.add(jackHat)
  jackClown.visible=false
  addSolid(6.5,20.5,2.2,2.2,2.0)

  // 3) Toy Bowling Pins at (-5.5, 0, 14.5)
  const pinOffsets=[[0,0],[-.75,-1.1],[.75,-1.1],[-1.5,-2.2],[0,-2.2],[1.5,-2.2]]
  for(const [ox,oz] of pinOffsets){
    const pg=G(scene,-5.5+ox,0,14.5+oz)
    D(pg,0xfffaf2,0,.55,0,.26,1.1)
    O(pg,0xfffaf2,0,1.22,0,.2)
    D(pg,0xf0485c,0,.9,0,.27,.14)
    bowlingPins.push({node:pg,x:-5.5+ox,z:14.5+oz,knocked:false,vel:new T.Vector3()})
  }

  // 4) Giant Red & Gold Parade Drum Trampoline at (13.5, 0, 18.2)
  const drumNode=G(scene,13.5,.8,18.2)
  D(drumNode,0xe64552,0,0,0,2.2,1.6)
  D(drumNode,0xfff5d6,0,.82,0,2.1,.16)
  D(drumNode,0xffd75e,0,.7,0,2.26,.22)
  const drumPad={x:13.5,z:18.2,r:2.25,topY:1.7,boost:16.5,node:drumNode,squash:0,squashV:0}

  // ===== ZONE 26: BLOCK CITY (积木城市 — East Side) =====
  // South Block Terrace (14.5, 0, 10.5, topY = 2.4) + Stairs from Drum/Floor
  B(scene,0xffc95c,14.5,1.2,10.5,10.5,2.4,6.4,.18)
  addSolid(14.5,10.5,10.5,6.4,2.4)
  B(scene,0x7ce0b8,8.5,.6,13.2,3.4,1.2,2.8,.14)
  addSolid(8.5,13.2,3.4,2.8,1.2)

  // North Block Terrace (15.5, 0, -4.5, topY = 5.2)
  B(scene,0x64b8f2,15.5,2.6,-4.5,12.5,5.2,9.2,.2)
  addSolid(15.5,-4.5,12.5,9.2,5.2)

  // 2 Carryable Giant Wooden Letter Blocks (lifted by 熊哥哥 or Auto-Assist!)
  const blockSpecs=[
    {id:0,x:10.8,y:2.4,z:12.0,col:0xf25c6e,letter:'M'},
    {id:1,x:17.2,y:2.4,z:10.5,col:0x52c48c,letter:'♥'}
  ]
  for(const bs of blockSpecs){
    const node=G(scene,bs.x,bs.y+1.0,bs.z)
    B(node,bs.col,0,0,0,2.0,2.0,2.0,.16)
    makePanel(node,0,0,1.02,1.5,1.5,c=>{
      c.fillStyle='#fff6dc';c.fillRect(0,0,512,512)
      c.fillStyle='#5c2c24';c.font='bold 310px sans-serif';c.textAlign='center'
      c.fillText(bs.letter,256,355)
    })
    carryBlocks.push({id:bs.id,node,x:bs.x,y:bs.y,z:bs.z,carried:false,placedSlot:-1})
  }

  // 2 Glowing Bridge Sockets spanning the Block City Gap (z ∈ [0.1, 7.2])!
  const slotSpecs=[
    {id:0,x:13.5,y:2.4,z:5.4,topY:3.6,col:0xffe478},
    {id:1,x:13.5,y:3.6,z:1.8,topY:5.2,col:0x7ceeff}
  ]
  for(const sl of slotSpecs){
    const ring=new T.Mesh(new T.TorusGeometry(1.35,.12,8,28),glowMat(sl.col,.85))
    ring.rotation.x=PI/2
    ring.position.set(sl.x,sl.y+.1,sl.z)
    scene.add(ring)
    const solid=addSolid(sl.x,sl.z,3.6,3.4,sl.topY,0,'blockBridge')
    solid.min.set(999,999,999);solid.max.set(999,999,999)
    const visual=B(scene,sl.col,sl.x,sl.topY/2,sl.z,3.4,sl.topY,3.2,.18)
    visual.visible=false
    blockSlots.push({...sl,ring,solid,visual,filled:false})
  }

  // Hidden Family Photo Cubby on Far East Edge (22.8, 0, 2.8) behind a Tall Fence (Bunny Super Jump!)
  B(scene,0xffa6b8,20.2,1.8,2.8,.8,3.6,6.8,.14)
  addSolid(20.2,2.8,.8,6.8,3.6)
  const photoFrame=G(scene,23.0,1.2,2.8)
  B(photoFrame,0xffd07a,0,0,0,1.65,1.25,.16,.06)
  makePanel(photoFrame,0,0,.1,1.38,1.0,c=>{
    c.fillStyle='#fff6d9';c.fillRect(0,0,512,512)
    c.fillStyle='#ffd4a8';c.fillRect(24,24,464,464)
    const pals=[[130,300,'#b88360',46],[256,280,'#fff7ee',46],[380,300,'#80462e',46]]
    for(const [bx,by,col,r] of pals){
      c.fillStyle=col;c.beginPath();c.arc(bx,by,r,0,PI*2);c.fill()
      c.fillStyle='#241c28'
      c.beginPath();c.arc(bx-11,by-4,5,0,PI*2);c.fill()
      c.beginPath();c.arc(bx+11,by-4,5,0,PI*2);c.fill()
    }
    c.fillStyle='#b84428';c.font='bold 44px sans-serif';c.textAlign='center'
    c.fillText('♥ 积木城堡合影 ♥',256,112)
  })
  photoFrame.rotation.y=-PI/2

  // ===== ZONE 27: CLOCKWORK SPEEDWAY (发条小熊 — West-Center) =====
  // Raised Domino Viaduct (-15.0, 0, 7.2, topY = 4.2) with a smooth wooden Speed Ramp!
  B(scene,0xf2c978,-15.0,2.1,7.2,6.4,4.2,6.2,.18)
  addSolid(-15.0,7.2,6.4,6.2,4.2)
  function clockRampAt(x,z){
    if(abs(x-(-15.0))>2.2||z<10.2||z>16.0)return null
    const t=clamp((16.0-z)/5.8,0,1)
    return t*4.25
  }
  const cRamp=B(scene,0xff9e5e,-15.0,2.0,13.1,4.2,.3,7.2,.08)
  cRamp.rotation.x=.64

  // ===== ZONE 28: WOODEN TOY TRAIN RAILWAY (玩具火车!) =====
  const trainTrack={cx:-1.5,cz:1.2,rx:10.5,rz:7.6}
  // Wooden oval rail sleepers + tracks!
  for(let i=0;i<36;i++){
    const a=i/36*PI*2
    const tx=trainTrack.cx+cos(a)*trainTrack.rx
    const tz=trainTrack.cz+sin(a)*trainTrack.rz
    const sl=B(scene,0x99653c,tx,.06,tz,.42,.12,1.6,.02)
    sl.rotation.y=-a
    sl.castShadow=false
  }
  // Toy Wooden Steam Locomotive (`train`)
  const train=G(scene,trainTrack.cx+trainTrack.rx,.2,trainTrack.cz)
  B(train,0xe63c48,0,.65,0,1.5,1.1,2.8,.18) // Red cab & boiler
  D(train,0x2a334a,0,1.4,.75,.34,.95)      // Smokestack
  B(train,0xffd75e,0,1.35,-.75,1.56,.95,1.2,.14) // Yellow cabin roof
  for(const sx of [-.82,.82])for(const sz of [-.85,0,.85]){
    D(train,0xffc94d,sx,.38,sz,.36,.22).rotation.z=PI/2
  }
  const trainPuff=O(train,glowMat(0xffffff,.65),0,2.15,.75,.42)
  trainPuff.castShadow=false

  // Railway Junction Switch at (-11.5, 0, -2.5) — raises Express Drawbridge to Toy Giant Citadel!
  const railSwitch=G(scene,-11.5,0,-2.5)
  B(railSwitch,0x49566e,0,.6,0,1.2,1.2,1.2,.1)
  const switchLever=G(railSwitch,0,1.2,0)
  B(switchLever,0xff644d,0,.7,0,.22,1.4,.22,.05)
  O(switchLever,glowMat(0xffe46b),0,1.45,0,.32).castShadow=false
  addSolid(-11.5,-2.5,1.3,1.3,1.8)

  // Express Drawbridge ramp raised when Railway Switch is flipped (connects -11.5, 0 -> Citadel -11.5, 5.2)!
  const drawbridge=B(scene,0xffb35c,-11.5,2.5,-8.5,4.2,.38,8.6,.1)
  drawbridge.rotation.x=.55
  drawbridge.visible=false
  function drawbridgeAt(x,z){
    if(!railSwitched||abs(x-(-11.5))>2.2||z<-12.8||z>-4.4)return null
    const t=clamp((-4.4-z)/8.4,0,1)
    return t*5.25
  }

  // ===== ZONE 29: PAPER AIRPLANE AIRPORT TOWER (纸飞机飞行员!) =====
  // High Airport Deck (16.5, 0, -14.0, topY = 10.6) + Block Steps from North Block Terrace (y=5.2 -> 7.9 -> 10.6)
  B(scene,0xff82a3,16.5,6.5,-9.5,5.2,2.7,3.8,.16)
  addSolid(16.5,-9.5,5.2,3.8,7.9)
  B(scene,0xfff3d9,16.5,5.3,-15.2,9.4,10.6,7.6,.22)
  addSolid(16.5,-15.2,9.4,7.6,10.6)
  // Runway arrows painted on Airport Deck!
  makePanel(scene,16.5,10.64,-15.2,8.4,6.4,c=>{
    c.fillStyle='#3d4e73';c.fillRect(0,0,512,512)
    c.fillStyle='#ffe478';c.font='bold 96px sans-serif';c.textAlign='center'
    c.fillText('◀ 纸飞机跑道',256,285)
  },0,-PI/2)

  // Giant Folded White & Gold Paper Airplane!
  const airplane=G(scene,16.5,11.35,-15.2)
  // Sleek triangular folded wings
  const wingGeo=new T.ConeGeometry(2.1,4.2,3)
  wingGeo.rotateX(PI/2)
  wingGeo.scale(1.1,.22,1)
  const wingMesh=new T.Mesh(wingGeo,new T.MeshStandardMaterial({color:0xfffcf5,roughness:.35}))
  airplane.add(wingMesh)
  // Golden center crease fin
  B(airplane,0xffd75e,0,-.22,0,.18,.68,3.8,.04)
  airplane.rotation.y=-PI/2

  // 3 Golden Sky Flight Rings high over the Toy Room!
  const skyRingCoords=[[5.0,14.2,-12.0],[-8.5,14.8,-4.5],[-1.0,13.6,7.8]]
  for(let i=0;i<skyRingCoords.length;i++){
    const [rx,ry,rz]=skyRingCoords[i]
    const node=G(scene,rx,ry,rz)
    const mat=new T.MeshStandardMaterial({color:0xffe46b,emissive:0xffa824,emissiveIntensity:.95})
    const torus=new T.Mesh(new T.TorusGeometry(2.4,.18,10,32),mat)
    node.add(torus)
    skyRings.push({id:i,x:rx,y:ry,z:rz,node,torus,mat,passed:false})
  }

  // ===== ZONE 30: RUNAWAY WOODEN TOY GIANT BOSS (失控的玩具巨人!) =====
  const arena={x:-9.0,y:5.2,z:-19.2}
  B(scene,0xffe8c2,-9.0,2.6,-19.0,19.0,5.2,13.0,.24)
  addSolid(-9.0,-19.0,19.0,13.0,5.2,0,'toyArena')

  // Colossal Colorful Wooden Block Giant (`giant`) at (-9.0, 5.2, -19.2)!
  const giant=G(scene,arena.x,arena.y,arena.z)
  // Chunky block boots & torso
  B(giant,0x4978b8,-1.35,1.0,0,1.6,2.0,2.0,.16)
  B(giant,0x4978b8,1.35,1.0,0,1.6,2.0,2.0,.16)
  B(giant,0xe6525e,0,3.4,0,4.2,3.2,2.6,.22)
  // Transparent Chest Window holding 小笨笨!
  B(giant,new T.MeshStandardMaterial({color:0xbef2ff,transparent:true,opacity:.45}),0,3.4,1.34,2.0,1.8,.12,.06)
  // Block Head & Googly Button Eyes & Spinning Helicopter Beanie!
  const giantHead=G(giant,0,6.1,0)
  B(giantHead,0xffcf5c,0,0,0,2.6,2.2,2.4,.22)
  for(const s of [-1,1]){
    O(giantHead,0xffffff,s*.62,.2,1.22,.34,.34,.12)
    O(giantHead,0x1d1c29,s*.62,.2,1.32,.16,.16,.08)
  }
  const giantArms=[]
  for(const s of [-1,1]){
    const arm=G(giant,s*2.65,4.2,0)
    B(arm,0x52c48c,s*.2,-1.1,0,1.1,2.6,1.1,.16)
    giantArms.push(arm)
  }
  // Oversized Golden Wind-Up Key spinning wildly above/behind Giant!
  const giantKey=G(giant,0,7.8,0)
  D(giantKey,0xffd752,0,-.4,0,.22,1.0)
  for(const s of [-1,1]){
    const loop=new T.Mesh(new T.TorusGeometry(.72,.16,10,24),new T.MeshStandardMaterial({color:0xffd752,emissive:0xc98a18,emissiveIntensity:.75}))
    loop.position.set(s*.68,.35,0)
    giantKey.add(loop)
  }
  addSolid(arena.x,arena.z,4.2,2.8,7.2,5.2,'giantBoss')

  // Rolling Wooden Wheel Shockwave Ring
  const wheelWave=new T.Mesh(new T.TorusGeometry(1,.17,8,44),glowMat(0xff9e5c,.88))
  wheelWave.rotation.x=PI/2
  wheelWave.position.set(arena.x,arena.y+.36,arena.z)
  wheelWave.visible=false
  scene.add(wheelWave)

  // 3 Loose Toy Fasteners around the Giant!
  const fastCoords=[[-14.8,6.6,-18.8],[-9.0,7.4,-23.4],[-3.2,6.6,-18.8]]
  for(let i=0;i<3;i++){
    const [fx,fy,fz]=fastCoords[i]
    const node=G(scene,fx,fy,fz)
    const mat=new T.MeshStandardMaterial({color:0xffb84d,emissive:0xc96b14,emissiveIntensity:.8})
    const gear=new T.Mesh(new T.TorusGeometry(.72,.22,8,12),mat)
    node.add(gear)
    O(node,glowMat(0xfff0a8),0,0,0,.32).castShadow=false
    const beam=D(scene,glowMat(0xffd270,.6),0,0,0,.09,1)
    beam.castShadow=false
    const aPos=new T.Vector3(fx,fy,fz),bPos=new T.Vector3(arena.x,arena.y+3.5,arena.z)
    beam.position.lerpVectors(aPos,bPos,.5)
    beam.scale.y=aPos.distanceTo(bPos)
    beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),bPos.clone().sub(aPos).normalize())
    fasteners.push({id:i,pos:aPos,baseY:fy,node,beam,popped:false})
  }

  // ===== 3 COLLECTIBLE GOLDEN TOY GEARS (黄金发条齿轮) =====
  const gearCoords=[
    [-15.0,5.5,7.2,'发条高台的黄金齿轮'],
    [-1.5,2.4,-6.4,'玩具铁路的黄金齿轮'],
    [16.5,12.2,-15.2,'纸飞机机场的黄金齿轮']
  ]
  for(let i=0;i<gearCoords.length;i++){
    const [gx,gy,gz,label]=gearCoords[i]
    const node=G(scene,gx,gy,gz)
    const torus=new T.Mesh(new T.TorusGeometry(.45,.15,8,12),new T.MeshStandardMaterial({color:0xffe054,emissive:0xe69214,emissiveIntensity:1.0}))
    node.add(torus)
    O(node,glowMat(0xfff2a8,.3),0,0,0,.78).castShadow=false
    gears.push({id:i,x:gx,y:gy,z:gz,baseY:gy,label,node,collected:false})
  }

  // ===== GRAPPLE HOOKS =====
  function addHook(id,x,y,z,kind='swing',label='帽绳摆荡',radius=9.8){
    const node=G(scene,x,y,z)
    O(node,glowMat(0xffe885),0,0,0,.3).castShadow=false
    const ring=new T.Mesh(
      new T.TorusGeometry(.55,.08,8,24),
      glowMat(kind==='boss'?0xff96c8:kind==='fastener'?0xffc85c:0x9cf4ff,.94)
    )
    node.add(ring)
    hooks.push({id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius})
  }
  addHook('rail-switch-hook',-11.5,2.4,-2.5,'railSwitch','用帽绳扳动火车道岔升起吊桥！',9.5)
  addHook('airport-hook',16.5,11.6,-11.0,'swing','荡上纸飞机起飞机场！',11.5)
  addHook('citadel-hook',-11.5,6.8,-13.5,'swing','飞上玩具巨人城堡！',11.0)
  fasteners.forEach((f,i)=>{
    addHook('fast-'+i,f.pos.x,f.pos.y,f.pos.z,'fastener','拆下失控巨人的螺丝齿轮！',9.8)
  })
  addHook('boss-key',arena.x,arena.y+7.6,arena.z,'boss','拔出玩具巨人的失控大发条！',12.0)
  hooks.at(-1).active=false

  // ===== Dynamic World State =====
  let railSwitched=false
  let trainAngle=0
  let jackOpen=false
  let bossDefeated=false
  let waveTimer=3.5
  let waveRadius=-1

  function setRailSwitched(v){
    railSwitched=v
    drawbridge.visible=v
    switchLever.rotation.z=v?.55:-.55
    const h=hooks.find(k=>k.id==='rail-switch-hook')
    if(h&&v){h.active=false;h.node.visible=false}
  }

  function fillBlockSlot(slot,block){
    slot.filled=true
    slot.visual.visible=true
    slot.ring.visible=false
    slot.solid.min.set(slot.x-1.8,0,slot.z-1.7)
    slot.solid.max.set(slot.x+1.8,slot.topY,slot.z+1.7)
    if(block){
      block.carried=false
      block.placedSlot=slot.id
      block.node.visible=false
    }
  }

  function openJackBox(){
    jackOpen=true
    jackClown.visible=true
  }

  function setBossDefeated(){
    bossDefeated=true
    wheelWave.visible=false
    waveRadius=-1
    fasteners.forEach(f=>{f.popped=true;f.node.visible=false;f.beam.visible=false})
    hooks.filter(h=>h.kind==='fastener'||h.kind==='boss').forEach(h=>h.active=false)
  }

  function updateWorld(time,dt,playerPos){
    // Parade Drum squash spring
    const df=-drumPad.squash*44-drumPad.squashV*6.6
    drumPad.squashV+=df*dt
    drumPad.squash+=drumPad.squashV*dt
    const sy=clamp(1+drumPad.squash,.58,1.26)
    drumPad.node.scale.set(1-(sy-1)*.38,sy,1-(sy-1)*.38)

    // Jack-in-the-box spring wobble
    if(jackOpen){
      jackClown.rotation.z=sin(time*8)*.18
      jackClown.position.y=1.45+abs(sin(time*6))*.16
    }

    // Bowling pins knock tumble
    for(const pin of bowlingPins){
      if(pin.knocked){
        pin.node.position.addScaledVector(pin.vel,dt)
        pin.vel.multiplyScalar(Math.exp(-3.5*dt))
        pin.node.rotation.x=T.MathUtils.damp(pin.node.rotation.x,PI/2,6,dt)
      }
    }

    // Wooden Toy Train chugging smoothly along oval railway!
    const trainSpeed=railSwitched?.65:.42
    trainAngle=(trainAngle+dt*trainSpeed)%(PI*2)
    const tx=trainTrack.cx+cos(trainAngle)*trainTrack.rx
    const tz=trainTrack.cz+sin(trainAngle)*trainTrack.rz
    const nx=trainTrack.cx+cos(trainAngle+.05)*trainTrack.rx
    const nz=trainTrack.cz+sin(trainAngle+.05)*trainTrack.rz
    train.position.set(tx,.2,tz)
    train.rotation.y=Math.atan2(nx-tx,nz-tz)
    trainPuff.position.y=2.15+(time*1.8%1)*1.4
    trainPuff.scale.setScalar(.35+(time*1.8%1)*.5)

    // Sky rings shimmer
    for(const sr of skyRings){
      sr.torus.rotation.z=time*(sr.passed?3.2:1.2)
      sr.mat.color.set(sr.passed?0x7ce8a8:0xffe46b)
      sr.mat.emissive.set(sr.passed?0x26b86c:0xffa824)
    }

    // Boss Giant animations & fasteners
    let leftFast=0
    for(const f of fasteners){
      f.node.visible=!f.popped
      f.beam.visible=!f.popped
      const h=hooks.find(k=>k.id==='fast-'+f.id)
      if(!f.popped){
        leftFast++
        f.pos.y=f.baseY+sin(time*2.6+f.id*2)*.24
        f.node.position.y=f.pos.y
        f.node.rotation.z=time*2.4
        if(h){h.active=true;h.pos.copy(f.pos);h.node.position.copy(f.pos)}
      }else if(h)h.active=false
    }
    const bh=hooks.find(k=>k.id==='boss-key')
    if(bh)bh.active=!bossDefeated&&leftFast===0

    if(!bossDefeated){
      giantKey.rotation.y+=dt*(leftFast===0?10:4.5)
      giantHead.rotation.y=sin(time*2.2)*.35
      giantArms[0].rotation.x=sin(time*4)*.6
      giantArms[1].rotation.x=-sin(time*4)*.6
      const inArena=playerPos&&hypot(playerPos.x-arena.x,playerPos.z-arena.z)<11.5&&playerPos.y>4.6
      if(inArena){
        waveTimer-=dt
        if(waveTimer<=0&&waveRadius<0){waveRadius=2.2;waveTimer=4.8;wheelWave.visible=true}
      }
      if(waveRadius>0){
        waveRadius+=dt*5.8
        wheelWave.scale.setScalar(waveRadius)
        if(waveRadius>9.8){waveRadius=-1;wheelWave.visible=false}
      }
    }else{
      giantKey.rotation.y+=dt*.4
      giantHead.rotation.y=sin(time*1.5)*.2
      giantArms[0].rotation.z=-2.2-.2*sin(time*6)
      giantArms[1].rotation.z=2.2+.2*sin(time*6)
      scene.background.lerp(festBg,1-Math.exp(-2.5*dt))
      scene.fog.color.copy(scene.background)
    }

    // Grapple hooks, gears, photo bob
    for(const h of hooks){
      h.node.visible=h.active
      if(h.active){h.ring.rotation.y=time*2.2;h.ring.rotation.x=sin(time*1.7)*.5}
    }
    for(const g of gears){
      g.node.visible=!g.collected
      if(!g.collected){g.node.position.y=g.baseY+sin(time*3.1+g.id)*.24;g.node.rotation.y=time*2.5}
    }
    if(photoFrame.visible)photoFrame.rotation.y=-PI/2+sin(time*1.5)*.16

    return {waveRadius,leftFast}
  }

  return {
    solids,hooks,carryBlocks,blockSlots,bowlingPins,skyRings,gears,fasteners,
    arena,drumPad,train,airplane,photoFrame,giant,
    clockRampAt,drawbridgeAt,setRailSwitched,fillBlockSlot,openJackBox,setBossDefeated,updateWorld,
    get railSwitched(){return railSwitched},
    get bossDefeated(){return bossDefeated}
  }
}
