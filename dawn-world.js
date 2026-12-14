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

// Playable Penguin Speed Partner (小企鹅 · 企企) for Chapter 8's Grand Squad!
export function buildPenguinActor(parent){
  const root=G(parent)
  const pivot=G(root,0,.62,0)
  const body=G(pivot)
  O(body,0x243456,0,0,0,.44,.54,.38)
  O(body,0xfffbf2,0,-.04,.18,.33,.42,.24)
  const scarf=new T.Mesh(new T.TorusGeometry(.32,.08,10,22),new T.MeshStandardMaterial({color:0xf04e5e}))
  scarf.rotation.x=PI/2;scarf.position.set(0,.34,0);body.add(scarf)
  const head=G(body,0,.56,.02)
  O(head,0x243456,0,0,0,.38,.34,.34)
  O(head,0xfffbf2,0,-.06,.16,.28,.22,.22)
  const beak=new T.Mesh(new T.ConeGeometry(.11,.24,10),new T.MeshStandardMaterial({color:0xff9c2b}))
  beak.rotation.x=PI/2;beak.position.set(0,-.04,.38);head.add(beak)
  for(const s of [-1,1]){
    O(head,0x191a26,s*.14,.05,.3,.055,.065,.035)
    O(head,0xffffff,s*.14-.015,.07,.33,.018)
    O(head,0xff9aa8,s*.23,-.04,.26,.055,.03,.02)
  }
  const flippers=[],feet=[]
  for(const s of [-1,1]){
    const fl=G(body,s*.42,.18,0);O(fl,0x243456,s*.04,-.18,0,.09,.32,.16);flippers.push(fl)
    const ft=G(pivot,s*.18,-.52,.08);B(ft,0xff9c2b,0,0,.05,.18,.08,.28,.03);feet.push(ft)
  }
  let stride=0
  function animate(t,dt,moving,air,dizzy=false,action=''){
    if(moving)stride+=dt*13
    const sw=moving?sin(stride):0
    pivot.position.y=.62+abs(sw)*.06
    body.rotation.z=sw*.18
    head.rotation.y=sin(t*1.6)*.15*(moving?0:1)
    for(let i=0;i<2;i++){
      const s=i*2-1
      flippers[i].rotation.z=s*(air?1.5:action==='wave'&&i===1?1.8+.4*sin(t*12):.28+abs(sw)*.45)
      feet[i].rotation.x=s*sw*.55
    }
  }
  return {root,pivot,body,animate}
}

// Custom Heartfelt Forgotten Patchwork Plush Bear (阿旧 · 补丁小熊)
function buildOldToy(parent){
  const root=G(parent)
  const pivot=G(root,0,.82,0)
  const body=G(pivot)
  // Warm vintage faded oatmeal-tan & lavender patchwork body!
  O(body,0xc9b29b,0,0,0,.4,.46,.34)
  O(body,0xe8d9c8,0,-.04,.18,.28,.3,.18)
  // Stitched coral-red heart patch on chest!
  B(body,0xe86b7a,-.12,.14,.31,.18,.18,.05,.04).rotation.z=.22
  // Faded lavender neck ribbon
  const rib=new T.Mesh(new T.TorusGeometry(.28,.06,8,20),new T.MeshStandardMaterial({color:0xb896e0}))
  rib.rotation.x=PI/2;rib.position.set(0,.34,0);body.add(rib)
  // Head with one cute tilted ear & mismatched button eyes!
  const head=G(body,0,.64,.02)
  O(head,0xc9b29b,0,0,0,.48,.44,.42)
  // Stitched lavender patch on forehead
  B(head,0xb896e0,.2,.22,.32,.18,.14,.05,.03).rotation.z=-.28
  // Ears (one cute slightly flopped ear!)
  const earL=G(head,-.34,.32,-.02);O(earL,0xc9b29b,0,0,0,.17,.17,.1);O(earL,0x8f7460,0,0,.06,.1,.1,.04)
  const earR=G(head,.34,.28,-.02);earR.rotation.z=-.48;O(earR,0xb896e0,0,0,0,.17,.17,.1);O(earR,0x8f7460,0,0,.06,.1,.1,.04)
  // Mismatched button eyes (shiny round button + stitched cross button!)
  O(head,0x241c28,-.19,.02,.4,.075,.075,.04)
  O(head,0xffffff,-.21,.04,.44,.022)
  O(head,0xffe49c,.19,.02,.4,.08,.08,.04)
  B(head,0x3c2c38,.19,.02,.44,.11,.02,.02,0).rotation.z=.78
  B(head,0x3c2c38,.19,.02,.44,.11,.02,.02,0).rotation.z=-.78
  // Snout & gentle smile
  O(head,0xe8d9c8,0,-.13,.38,.22,.16,.13)
  O(head,0x593c36,0,-.1,.5,.09,.06,.04)
  const arms=[],legs=[]
  for(const s of [-1,1]){
    const arm=G(body,s*.36,.2,0);O(arm,s>0?0xc9b29b:0xd4c2b2,0,-.22,0,.12,.28,.12);arms.push(arm)
    const leg=G(pivot,s*.18,-.42,0);O(leg,0xc9b29b,0,-.18,.04,.15,.22,.18);legs.push(leg)
  }
  function animate(time,happy=false){
    if(happy){
      pivot.position.y=.82+abs(sin(time*6.5))*.2
      head.rotation.x=-.08
      head.rotation.z=sin(time*4)*.12
      arms[0].rotation.z=-1.6-.4*sin(time*10)
      arms[1].rotation.z=1.6+.4*sin(time*10)
      legs[0].rotation.x=0;legs[1].rotation.x=0
    }else{
      // Gently sitting shyly holding knees before Mengmeng reaches out!
      pivot.position.y=.56+sin(time*2)*.02
      head.rotation.x=.15+sin(time*1.5)*.06
      head.rotation.z=sin(time*1.2)*.08
      arms[0].rotation.z=-.25;arms[1].rotation.z=.25
      legs[0].rotation.x=-1.35;legs[1].rotation.x=-1.35
    }
  }
  return {root,pivot,animate}
}

export function buildDawnWorld(scene){
  const solids=[]
  const hooks=[]
  const clues=[]
  const gravCrystals=[]
  const movingGears=[]   // Time-freezable moving clockwork platforms!
  const coopSwitches=[]  // 3 partner switches for Grand Gate!
  const lanterns=[]      // 3 circling memory lanterns around 阿旧
  const stars=[]         // 3 memory stars

  function addSolid(x,z,w,d,h,low=0,tag=''){
    const box=new T.Box3(
      new T.Vector3(x-w/2,low,z-d/2),
      new T.Vector3(x+w/2,h,z+d/2)
    )
    box.tag=tag
    solids.push(box)
    return box
  }

  // ===== Pre-Dawn 05:00 -> Golden Sunrise 06:00 Atmosphere! =====
  const nightBg=new T.Color(0x1b1a3b)
  const freezeBg=new T.Color(0x16384f)
  const dawnBg=new T.Color(0x694c6e)
  const sunriseBg=new T.Color(0xf2a679)
  scene.background=nightBg.clone()
  scene.fog=new T.FogExp2(0x1f1e42,.0085)

  const hemi=new T.HemisphereLight(0xc9d4ff,0xffc79e,1.4)
  scene.add(hemi)

  const dawnSun=new T.DirectionalLight(0xffd9a8,1.5)
  dawnSun.position.set(14,32,-18)
  dawnSun.castShadow=true
  dawnSun.shadow.mapSize.set(2048,2048)
  Object.assign(dawnSun.shadow.camera,{left:-32,right:32,top:30,bottom:-30,far:96})
  dawnSun.shadow.normalBias=.03
  dawnSun.shadow.bias=-.0002
  scene.add(dawnSun)

  const atticGlow=new T.PointLight(0xffcf82,110,36,1.4)
  atticGlow.position.set(0,10,16)
  scene.add(atticGlow)

  const sanctuaryGlow=new T.PointLight(0xffe09c,135,38,1.3)
  sanctuaryGlow.position.set(-8.5,14,-19.2)
  scene.add(sanctuaryGlow)

  // ===== Grand Attic Storage Room Floor & Warm Timber Shell (56 x 54) =====
  for(let i=0;i<26;i++){
    B(scene,[0x8f6249,0x855a42,0x996b52][i%3],0,-.12,i*2-25,56,.24,1.98,.01).castShadow=false
  }

  const wallDefs=[
    [0,15,-26,56,30,0],
    [0,15,26,56,30,PI],
    [-27,15,0,52,30,PI/2],
    [27,15,0,52,30,-PI/2]
  ]
  for(const [x,y,z,w,h,ry] of wallDefs){
    const wg=G(scene,x,0,z)
    wg.rotation.y=ry
    B(wg,0x2e2a4a,0,y,-.22,w,h,.44,0).castShadow=false
    B(wg,0x493f66,0,3.2,.05,w,6.4,.18,0).castShadow=false
    B(wg,0xd6a874,0,6.5,.14,w,.34,.28,.06).castShadow=false
  }

  // Giant Arched Sunrise Attic Window on Back Wall (z = -25.6) — transitions from 05:00 Starry Sky to 06:00 Golden Sunrise!
  const skyCanvas=document.createElement('canvas')
  skyCanvas.width=512;skyCanvas.height=512
  const skyCtx=skyCanvas.getContext('2d')
  const skyTex=new T.CanvasTexture(skyCanvas)
  skyTex.colorSpace=T.SRGBColorSpace
  const windowMesh=new T.Mesh(new T.PlaneGeometry(34,13),new T.MeshBasicMaterial({map:skyTex}))
  windowMesh.position.set(-4,17.5,-25.6)
  scene.add(windowMesh)
  // Window mullions
  for(const wx of [-21,-12.5,-4,4.5,13])B(scene,0xffe4b8,wx,17.5,-25.4,.35,13.2,.3,0).castShadow=false
  for(const wy of [11,17.5,24])B(scene,0xffe4b8,-4,wy,-25.4,34.4,.35,.3,0).castShadow=false

  function paintDawnSky(sunrise=false){
    const g=skyCtx.createLinearGradient(0,0,0,512)
    if(!sunrise){
      g.addColorStop(0,'#121640');g.addColorStop(.6,'#3c346e');g.addColorStop(1,'#c77b88')
    }else{
      g.addColorStop(0,'#5298de');g.addColorStop(.45,'#ffba8a');g.addColorStop(1,'#fff2b2')
    }
    skyCtx.fillStyle=g;skyCtx.fillRect(0,0,512,512)
    if(!sunrise){
      skyCtx.fillStyle='#fff6d2'
      for(let i=0;i<90;i++)skyCtx.fillRect((i*83)%512,(i*i*53)%320,2+(i%3),2+(i%3))
    }
    // Rising golden sun on horizon!
    skyCtx.fillStyle=sunrise?'#fff8c4':'rgba(255,204,136,0.65)'
    skyCtx.beginPath();skyCtx.arc(256,sunrise?240:440,sunrise?92:74,0,PI*2);skyCtx.fill()
    skyTex.needsUpdate=true
  }
  paintDawnSky(false)

  // Floating Golden Memory Dust Motes
  const dustCount=120
  const dustGeo=new T.BufferGeometry()
  const dustPos=new Float32Array(dustCount*3)
  const dustSeed=[]
  for(let i=0;i<dustCount;i++){
    const x=(Math.random()-.5)*48,y=1+Math.random()*20,z=(Math.random()-.5)*46
    dustPos[i*3]=x;dustPos[i*3+1]=y;dustPos[i*3+2]=z
    dustSeed.push({x,y,z,sp:.5+Math.random()*.8,ph:Math.random()*6.28})
  }
  dustGeo.setAttribute('position',new T.BufferAttribute(dustPos,3))
  scene.add(new T.Points(dustGeo,new T.PointsMaterial({
    color:0xffe99c,size:.24,transparent:true,opacity:.85,depthWrite:false
  })))

  // ===== ZONE 36: THE MISSING TOYS (消失的玩具们 — South Attic Hall & Clues) =====
  // Towering Vintage Grandfather Clock at (0, 0, 12.2) — shows 05:00 -> 06:00!
  const clock=G(scene,0,0,12.2)
  B(clock,0x6e412b,0,4.2,0,3.2,8.4,2.0,.18)
  D(clock,0xfff3d6,0,6.6,1.04,1.2,.12).rotation.x=PI/2
  const hourHand=B(clock,0x291c24,0,6.6,1.16,.14,.75,.06,0)
  const minHand=B(clock,0x291c24,0,6.6,1.18,.09,1.0,.06,0)
  addSolid(0,12.2,3.4,2.2,8.4)

  // 3 Glowing Memory Clues linked by Golden Stitched Floor Threads!
  const clueDefs=[
    {id:0,x:-7.5,z:16.5,col:0xffb85c,title:'磨亮的旧扣子',msg:'一颗磨得发亮的木扣子，旁边落着一条金色丝线，指向储物间深处……'},
    {id:1,x:7.8,z:14.2,col:0xff9cb8,title:'褪色的生日贺卡',msg:'贺卡上写着：「给阿旧，谢谢你陪我度过第一个冬天。」'},
    {id:2,x:0,z:8.6,col:0xc49eff,title:'薰衣草小围巾',msg:'留着淡淡樟脑香的小围巾——阿旧是因为害怕孤单，才把玩具们藏起来的吗？'}
  ]
  for(const cd of clueDefs){
    const node=G(scene,cd.x,.65,cd.z)
    O(node,new T.MeshStandardMaterial({color:cd.col,emissive:cd.col,emissiveIntensity:.65}),0,0,0,.46,.22,.46)
    O(node,glowMat(0xffe894,.32),0,.35,0,.85).castShadow=false
    clues.push({...cd,node,found:false})
  }
  // Golden thread trail guiding eyes north
  for(let z=16;z>=-18;z-=2.4){
    B(scene,glowMat(0xffe078,.7),sin(z*.25)*1.4,.04,z,.14,.04,1.6,0).castShadow=false
  }

  // Easter Egg 1: Vintage Brass Gramophone at (-11.5, 0, 18.8)
  const gram=G(scene,-11.5,0,18.8)
  B(gram,0x7a482e,0,.8,0,2.2,1.6,2.2,.14)
  D(gram,0x1e1d26,0,1.68,0,.95,.1) // vinyl disc
  const horn=new T.Mesh(new T.ConeGeometry(1.1,2.2,16),new T.MeshStandardMaterial({color:0xf2c964}))
  horn.position.set(.4,2.7,-.2);horn.rotation.z=-.65
  gram.add(horn)
  addSolid(-11.5,18.8,2.4,2.4,2.2)

  // Easter Egg 2: Childhood Photo Album Stack at (11.8, 0, 18.8)
  const albumStack=G(scene,11.8,0,18.8)
  B(albumStack,0xc95264,0,.4,0,2.6,.8,2.0,.1)
  B(albumStack,0x5288b8,.1,1.15,.05,2.4,.7,1.9,.1).rotation.y=.14
  B(albumStack,0xffcf6b,-.05,1.8,0,2.2,.6,1.8,.1).rotation.y=-.12
  addSolid(11.8,18.8,2.8,2.2,2.2)

  // ===== ZONE 37: THE UPSIDE-DOWN ROOM (倒转的房间 — Ceiling Walking Hall!) =====
  // West Wing (x ∈ [-24, -8], z ∈ [-5, 11]): Solid Inverted Ceiling Deck at y = 11.4!
  const ceilY=11.4
  B(scene,0x4c3f73,-16.0,ceilY+.4,3.0,16.4,.8,16.8,.18)
  // Upside-down checkered rug & inverted bookshelf hanging from the ceiling!
  makePanel(scene,-16.0,ceilY-.03,3.0,11.5,10.0,c=>{
    c.fillStyle='#a84c6b';c.fillRect(0,0,512,512)
    c.strokeStyle='#ffe4a8';c.lineWidth=18;c.strokeRect(22,22,468,468)
    c.fillStyle='#ffe8b5';c.font='bold 64px sans-serif';c.textAlign='center'
    c.fillText('↕ 倒转天花板 ↕',256,276)
  },0,PI/2)
  // Upside-down chandelier hanging down from ceiling
  const chand=G(scene,-16.0,ceilY-1.6,3.0)
  D(chand,0xffd76b,0,.8,0,.18,1.6)
  O(chand,glowMat(0xfff0a8,.9),0,0,0,.68)

  // 2 Magenta Gravity-Flip Crystals! (One on floor at (-16, 1.4, 9.2), one on ceiling at (-16, 10.0, -3.5)!)
  function addGravCrystal(id,x,y,z,toInverted){
    const node=G(scene,x,y,z)
    const mat=new T.MeshStandardMaterial({color:0xf26bff,emissive:0xb824d9,emissiveIntensity:1.0})
    const oct=new T.Mesh(new T.OctahedronGeometry(.85,0),mat)
    node.add(oct)
    O(node,glowMat(0xffb5ff,.3),0,0,0,1.35).castShadow=false
    gravCrystals.push({id,x,y,z,toInverted,node})
  }
  addGravCrystal('grav-up',-16.0,1.5,9.2,true)
  addGravCrystal('grav-down',-16.0,9.8,-3.6,false)

  // Step-down landing platform on North end of Upside-Down Wing (-16.0, 4.6, -6.8) connecting to Central Bridge!
  B(scene,0x7c68b8,-16.0,2.3,-6.8,6.8,4.6,4.8,.18)
  addSolid(-16.0,-6.8,6.8,4.8,4.6)

  // ===== ZONE 38: THE HOUSE WHERE TIME STOPPED (时间停止的家 — Clockwork Wing!) =====
  // Raised Clockwork Summit at (18.2, 8.6, -4.5) + Hidden Photo Cubby at (22.6, 4.4, 4.2)
  B(scene,0x597399,18.2,4.3,-5.8,8.4,8.6,6.4,.2)
  addSolid(18.2,-5.8,8.4,6.4,8.6)
  B(scene,0x8c5a6e,22.2,2.2,4.2,5.6,4.4,5.4,.18)
  addSolid(22.2,4.2,5.6,5.4,4.4)

  // 3 Rapidly Oscillating Brass Clockwork Gear Platforms (Freeze with Shift Pocket Watch to cross effortlessly!)
  const gearSpecs=[
    {id:0,bx:14.2,by:2.2,bz:9.5,ax:3.2,ay:0,az:0,spd:2.4,r:2.1,col:0xffcf5c},
    {id:1,bx:15.2,by:4.5,bz:4.6,ax:0,ay:1.6,az:2.4,spd:2.6,r:2.1,col:0x7ce8ff},
    {id:2,bx:15.2,by:6.8,bz:-0.4,ax:3.4,ay:0,az:0,spd:2.8,r:2.1,col:0xff9cb8}
  ]
  for(const gs of gearSpecs){
    const node=G(scene,gs.bx,gs.by,gs.bz)
    D(node,gs.col,0,-.22,0,gs.r,.44)
    const rim=new T.Mesh(new T.TorusGeometry(gs.r+.06,.12,8,16),new T.MeshStandardMaterial({color:0xffe49c}))
    rim.rotation.x=PI/2;node.add(rim)
    movingGears.push({...gs,x:gs.bx,y:gs.by,z:gs.bz,node,t:gs.id*1.8})
  }

  // Fast Oscillating Brass Shutter guarding Hidden Family Photo at (19.6, 4.4, 4.2)!
  const shutterNode=B(scene,0xd69648,19.6,6.4,4.2,.65,4.0,4.8,.1)
  const shutterSolid=addSolid(19.6,4.2,.8,4.8,8.4,4.4,'shutter')

  // Hidden Family Photo behind Shutter Clock (23.4, 5.6, 4.2)
  const photoFrame=G(scene,23.4,5.6,4.2)
  B(photoFrame,0xffd07a,0,0,0,1.65,1.25,.16,.06)
  makePanel(photoFrame,0,0,.1,1.38,1.0,c=>{
    c.fillStyle='#fff6db';c.fillRect(0,0,512,512)
    c.fillStyle='#e8d6ff';c.fillRect(24,24,464,464)
    const pals=[[110,300,'#b88360',42],[205,285,'#c9b29b',42],[305,295,'#fff7ee',40],[395,305,'#243456',38]]
    for(const [bx,by,col,r] of pals){
      c.fillStyle=col;c.beginPath();c.arc(bx,by,r,0,PI*2);c.fill()
      c.fillStyle='#241c28'
      c.beginPath();c.arc(bx-9,by-4,4,0,PI*2);c.fill()
      c.beginPath();c.arc(bx+9,by-4,4,0,PI*2);c.fill()
    }
    c.fillStyle='#5c3a7a';c.font='bold 42px sans-serif';c.textAlign='center'
    c.fillText('♥ 阿旧与大家的第一张合影 ♥',256,112)
  })
  photoFrame.rotation.y=-PI/2

  // ===== ZONE 39: EVERYONE TOGETHER! (大家一起上 — Grand 4-Partner Cooperative Gate!) =====
  // Central Elevated Cooperative Terrace (x ∈ [-11, 11], z ∈ [-11.5, -2.5], topY = 4.6)
  B(scene,0x4d4a7a,0,2.3,-7.0,22.0,4.6,9.2,.2)
  addSolid(0,-7.0,22.0,9.2,4.6)
  // Grand Staircase leading straight up from South Attic Hall (0, 0 -> 4.6, 4.0 -> -2.4)
  B(scene,0x8c6899,0,1.15,1.8,6.4,2.3,3.2,.14);addSolid(0,1.8,6.4,3.2,2.3)
  B(scene,0x9e78ad,0,2.3,-.8,6.4,4.6,2.8,.14);addSolid(0,-.8,6.4,2.8,4.6)

  // 3 Cooperative Partner Stations along the Grand Gate Terrace!
  const coopDefs=[
    {id:0,x:-6.8,y:8.2,z:-7.4,charReq:1,charName:'小兔子跳跳 (2)',col:0x7ce8b8,label:'跳高敲响兔子星铃'},
    {id:1,x:0,y:4.6,z:-6.6,charReq:2,charName:'熊哥哥 (3)',col:0xffb85c,label:'踩下熊哥哥巨力机关'},
    {id:2,x:6.8,y:4.6,z:-7.4,charReq:3,charName:'小企鹅企企 (4)',col:0x7ce8ff,label:'点亮企鹅疾速冰镜'}
  ]
  for(const cs of coopDefs){
    const node=G(scene,cs.x,cs.y,cs.z)
    const mat=new T.MeshStandardMaterial({color:cs.col,emissive:cs.col,emissiveIntensity:.6})
    if(cs.id===0){
      // Hanging high bell for Bunny Super Jump!
      D(node,0xd9b870,0,1.2,0,.12,2.4)
      O(node,mat,0,0,0,.78)
    }else{
      D(node,0x6e7b99,0,.12,0,1.5,.24)
      D(node,mat,0,.32,0,1.18,.24)
    }
    coopSwitches.push({...cs,node,mat,done:false})
  }

  // Giant Ornate Attic Sanctuary Gate blocking North Bridge (0, 4.6 -> 11.4, -11.4)!
  const gateLeft=B(scene,0xc9935c,-2.4,7.8,-11.4,4.6,6.4,.7,.14)
  const gateRight=B(scene,0xc9935c,2.4,7.8,-11.4,4.6,6.4,.7,.14)
  const gateSolid=addSolid(0,-11.4,9.6,.9,11.2,4.6,'grandGate')
  // Step ramp behind gate climbing from Central Bridge (y=4.6) up to North Sanctuary (y=7.4)!
  B(scene,0xffe0a8,0,6.0,-12.8,6.4,2.8,3.2,.14);addSolid(0,-12.8,6.4,3.2,7.4)

  // ===== ZONE 40: BEFORE DAWN (天亮之前 — Forgotten Memory Carousel & 阿旧!) =====
  const arena={x:-8.5,y:7.4,z:-19.2}
  B(scene,0xffe8c7,-4.5,3.7,-19.0,26.0,7.4,11.6,.26)
  addSolid(-4.5,-19.0,26.0,11.6,7.4,0,'dawnArena')

  // Warm Candle-Lit Memory Carousel Canopy centered on 阿旧 (-8.5, 7.4, -19.2)
  const carousel=G(scene,arena.x,arena.y,arena.z)
  D(carousel,0xfff6e0,0,.18,0,4.8,.36)
  D(carousel,0xffcf78,0,.38,0,4.5,.08)
  for(let i=0;i<6;i++){
    const a=i/6*PI*2
    D(carousel,0xd9a262,cos(a)*4.2,3.0,sin(a)*4.2,.14,5.6)
  }
  const roofCone=new T.Mesh(new T.ConeGeometry(5.2,2.4,12),new T.MeshStandardMaterial({color:0xc96b85}))
  roofCone.position.y=6.9
  carousel.add(roofCone)

  // 阿旧 (Forgotten Patchwork Plush Bear) sitting shyly in the carousel center!
  const oldToy=buildOldToy(scene)
  oldToy.root.position.set(arena.x,arena.y+.42,arena.z)

  // 3 Circling Golden Memory Lanterns around the Carousel (Freeze Time with Shift OR catch with F!)
  for(let i=0;i<3;i++){
    const node=G(scene,arena.x,arena.y+2.5,arena.z)
    const mat=new T.MeshStandardMaterial({color:0xffcf78,emissive:0xe68a1c,emissiveIntensity:.8})
    O(node,mat,0,0,0,.62,.78,.62)
    O(node,glowMat(0xfff2b2,.32),0,0,0,1.05).castShadow=false
    lanterns.push({id:i,node,mat,angle:i*(PI*2/3),radius:5.4,pos:node.position,lit:false})
  }

  // ===== 3 COLLECTIBLE MEMORY STARS (回忆星光) =====
  const starCoords=[
    [0,1.8,8.6,'储物间丝线的回忆星'],
    [-16.0,9.8,2.5,'倒转天花板的回忆星'],
    [18.2,9.8,-5.8,'时间齿轮塔的回忆星']
  ]
  for(let i=0;i<starCoords.length;i++){
    const [sx,sy,sz,label]=starCoords[i]
    const node=G(scene,sx,sy,sz)
    const gem=new T.Mesh(new T.OctahedronGeometry(.48,0),new T.MeshStandardMaterial({color:0xffe66b,emissive:0xffa61c,emissiveIntensity:1.0}))
    node.add(gem)
    O(node,glowMat(0xfff4b8,.32),0,0,0,.85).castShadow=false
    stars.push({id:i,x:sx,y:sy,z:sz,baseY:sy,label,node,collected:false})
  }

  // ===== GRAPPLE HOOKS =====
  function addHook(id,x,y,z,kind='swing',label='帽绳摆荡',radius=10.5){
    const node=G(scene,x,y,z)
    O(node,glowMat(0xffe885),0,0,0,.3).castShadow=false
    const ring=new T.Mesh(
      new T.TorusGeometry(.55,.08,8,24),
      glowMat(kind==='boss'?0xff96c8:kind==='lantern'?0xffe478:0x9cf4ff,.94)
    )
    node.add(ring)
    hooks.push({id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius})
  }
  addHook('bunny-bell-hook',-6.8,8.2,-7.4,'coop0','用帽绳敲响高处兔子星铃',9.8)
  addHook('clock-top-hook',16.2,9.6,-4.2,'swing','飞上时间齿轮高塔',11.0)
  lanterns.forEach((l,i)=>{
    addHook('lantern-'+i,arena.x,arena.y+2.5,arena.z,'lantern','点亮回忆灯笼（可先按 Shift 暂停时间）',10.5)
  })
  addHook('reach-oldtoy',arena.x,arena.y+1.8,arena.z,'boss','向阿旧伸出手，邀请它一起回家 ♥',9.8)
  hooks.at(-1).active=false

  // ===== Dynamic World State =====
  let gateOpen=false
  let gateProgress=0
  let finaleDone=false
  let clockTime=0

  function setGateOpen(){
    gateOpen=true
    gateSolid.min.set(999,999,999)
    gateSolid.max.set(999,999,999)
  }

  function setFinaleDone(){
    finaleDone=true
    setGateOpen()
    paintDawnSky(true)
    lanterns.forEach(l=>{l.lit=true;l.mat.color.set(0xfff5a8);l.mat.emissive.set(0xffb824)})
    hooks.filter(h=>h.kind==='lantern'||h.kind==='boss').forEach(h=>h.active=false)
  }

  function updateWorld(time,dt,timeFrozen,waltzPlaying,progressFrac){
    // Advance clock/world time ONLY when Time-Freeze isn't active!
    const effDt=timeFrozen?0:dt
    clockTime+=effDt

    // Sky & lighting progression from 05:00 -> 06:00 sunrise!
    const targetBg=finaleDone?sunriseBg:timeFrozen?freezeBg:nightBg.clone().lerp(dawnBg,clamp(progressFrac,0,1))
    scene.background.lerp(targetBg,1-Math.exp(-2.8*dt))
    scene.fog.color.copy(scene.background)
    dawnSun.intensity=T.MathUtils.damp(dawnSun.intensity,finaleDone?2.2:1.4+progressFrac*.4,3,dt)

    // Grandfather clock hands show 05:00 -> 06:00!
    const mins=finaleDone?60:Math.floor(progressFrac*55)
    hourHand.rotation.z=-(5+mins/60)/12*PI*2
    minHand.rotation.z=-(mins/60)*PI*2

    // Floating dust motes (freeze magically in mid-air when Time-Freeze active!)
    if(!timeFrozen){
      const arr=dustGeo.attributes.position.array
      for(let i=0;i<dustCount;i++){
        const s=dustSeed[i]
        arr[i*3]=s.x+sin(clockTime*s.sp+s.ph)*.85
        arr[i*3+1]=s.y+cos(clockTime*s.sp*.7+s.ph)*.55
        arr[i*3+2]=s.z+sin(clockTime*s.sp*.5+s.ph)*.85
      }
      dustGeo.attributes.position.needsUpdate=true
    }

    // Moving Clockwork Gear Platforms (STOP completely during Time-Freeze!)
    for(const mg of movingGears){
      mg.t+=effDt*mg.spd
      mg.x=mg.bx+sin(mg.t)*mg.ax
      mg.y=mg.by+sin(mg.t*.85)*mg.ay
      mg.z=mg.bz+cos(mg.t)*mg.az
      mg.node.position.set(mg.x,mg.y,mg.z)
      mg.node.rotation.y+=effDt*1.8
    }

    // Fast Oscillating Shutter guarding Hidden Photo (FREEZE when open with Shift!)
    const shutterLift=sin(clockTime*2.8)*.5+.5 // 0 closed .. 1 open
    const sy=6.4+shutterLift*3.2
    shutterNode.position.y=sy
    if(shutterLift>.55){
      shutterSolid.min.set(999,999,999);shutterSolid.max.set(999,999,999)
    }else{
      shutterSolid.min.set(19.2,4.4,1.8);shutterSolid.max.set(20.0,8.4,6.6)
    }

    // Grand Sanctuary Gate swing open
    if(gateOpen&&gateProgress<1){
      gateProgress=min(1,gateProgress+dt*1.6)
      gateLeft.position.x=-2.4-gateProgress*3.6
      gateRight.position.x=2.4+gateProgress*3.6
    }

    // Gramophone spin when waltz playing
    if(waltzPlaying)horn.rotation.y=sin(time*3)*.2

    // Gravity crystals spin
    for(const gc of gravCrystals){
      gc.node.rotation.y=time*2.2
      gc.node.rotation.x=sin(time*1.8)*.4
    }

    // Memory Lanterns orbiting Carousel (slow to standstill when Time Frozen!)
    let unlit=0
    for(const l of lanterns){
      if(!l.lit){
        unlit++
        l.angle+=effDt*1.35
      }else{
        l.angle+=effDt*.35
      }
      l.node.position.set(
        arena.x+cos(l.angle)*l.radius,
        arena.y+2.5+sin(clockTime*2.2+l.id)*.35,
        arena.z+sin(l.angle)*l.radius
      )
      const h=hooks.find(k=>k.id==='lantern-'+l.id)
      if(h){
        h.active=!l.lit
        h.pos.copy(l.node.position)
        h.node.position.copy(l.node.position)
      }
    }
    const bh=hooks.find(k=>k.id==='reach-oldtoy')
    if(bh)bh.active=!finaleDone&&unlit===0

    // 阿旧 animation
    oldToy.animate(time,finaleDone)

    // Clues, Hooks, Stars, Photo bob
    for(const cl of clues){
      cl.node.visible=!cl.found
      if(!cl.found)cl.node.rotation.y=time*2.0
    }
    for(const h of hooks){
      h.node.visible=h.active
      if(h.active){h.ring.rotation.y=time*2.2;h.ring.rotation.x=sin(time*1.7)*.5}
    }
    for(const st of stars){
      st.node.visible=!st.collected
      if(!st.collected){st.node.position.y=st.baseY+sin(time*3+st.id)*.22;st.node.rotation.y=time*2.4}
    }
    if(photoFrame.visible)photoFrame.rotation.y=-PI/2+sin(time*1.5)*.16

    return {unlit}
  }

  return {
    solids,hooks,clues,gravCrystals,movingGears,coopSwitches,lanterns,stars,
    arena,ceilY,oldToy,photoFrame,
    setGateOpen,setFinaleDone,updateWorld,
    get gateOpen(){return gateOpen},
    get finaleDone(){return finaleDone}
  }
}
