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

// Custom adorable 3D Penguin companion (小企鹅 · 企企)
function buildPenguin(parent){
  const root=G(parent)
  const pivot=G(root,0,.62,0)
  const body=G(pivot)
  // Plump navy body & snowy white belly
  O(body,0x243456,0,0,0,.44,.56,.38)
  O(body,0xfffbf2,0,-.04,.18,.33,.44,.24)
  // Cute red knitted scarf
  const scarf=new T.Mesh(
    new T.TorusGeometry(.32,.085,10,24),
    new T.MeshStandardMaterial({color:0xf04e5e})
  )
  scarf.rotation.x=PI/2
  scarf.position.set(0,.34,0)
  body.add(scarf)
  B(body,0xf04e5e,.16,.18,.31,.13,.32,.07,.03).rotation.z=-.2
  // Head
  const head=G(body,0,.58,.02)
  O(head,0x243456,0,0,0,.38,.35,.35)
  O(head,0xfffbf2,0,-.06,.16,.28,.22,.22)
  // Beak
  const beak=new T.Mesh(
    new T.ConeGeometry(.11,.24,10),
    new T.MeshStandardMaterial({color:0xff9c2b})
  )
  beak.rotation.x=PI/2
  beak.position.set(0,-.04,.4)
  head.add(beak)
  // Eyes & rosy cheeks
  for(const s of [-1,1]){
    O(head,0x191a26,s*.14,.05,.31,.055,.065,.035)
    O(head,0xffffff,s*.14-.015,.07,.34,.018)
    O(head,0xff9aa8,s*.23,-.04,.27,.06,.032,.02)
  }
  // Flippers & webbed feet
  const flippers=[],feet=[]
  for(const s of [-1,1]){
    const fl=G(body,s*.42,.18,0)
    O(fl,0x243456,s*.04,-.18,0,.09,.32,.16)
    flippers.push(fl)
    const ft=G(pivot,s*.18,-.52,.08)
    B(ft,0xff9c2b,0,0,.05,.18,.08,.28,.03)
    feet.push(ft)
  }
  function animate(time,moving=false,cheer=false){
    const waddle=moving?sin(time*11):0
    pivot.position.y=.62+abs(waddle)*.06+(cheer?abs(sin(time*7))*.22:0)
    body.rotation.z=waddle*.18+sin(time*2.5)*.03
    head.rotation.y=sin(time*1.6)*.18
    for(let i=0;i<2;i++){
      const s=i*2-1
      flippers[i].rotation.z=s*(cheer?1.3+.4*sin(time*12):.25+abs(waddle)*.45)
      feet[i].rotation.x=s*waddle*.55
    }
  }
  return {root,animate}
}

export function buildFridgeWorld(scene){
  const solids=[]
  const jellyPads=[]
  const hooks=[]
  const skateRings=[]
  const frostCrystals=[]
  const scoops=[]
  const seals=[]

  function addSolid(x,z,w,d,h,low=0,tag=''){
    const box=new T.Box3(
      new T.Vector3(x-w/2,low,z-d/2),
      new T.Vector3(x+w/2,h,z+d/2)
    )
    box.tag=tag
    solids.push(box)
    return box
  }

  // ===== Atmosphere & Lighting =====
  const coldBg=new T.Color(0x1b3759)
  const warmBg=new T.Color(0x3a2e52)
  const dawnBg=new T.Color(0x284b6e)
  scene.background=coldBg.clone()
  scene.fog=new T.FogExp2(0x1f3f63,.0105)

  const hemi=new T.HemisphereLight(0xdaf4ff,0x9bc8e8,1.45)
  scene.add(hemi)

  const fridgeLamp=new T.DirectionalLight(0xe6f8ff,1.55)
  fridgeLamp.position.set(14,28,16)
  fridgeLamp.castShadow=true
  fridgeLamp.shadow.mapSize.set(2048,2048)
  Object.assign(fridgeLamp.shadow.camera,{left:-32,right:32,top:30,bottom:-30,far:90})
  fridgeLamp.shadow.normalBias=.03
  fridgeLamp.shadow.bias=-.0002
  scene.add(fridgeLamp)

  // Warm golden bulb light near the fridge door plaza
  const doorLight=new T.PointLight(0xffe19c,115,30,1.45)
  doorLight.position.set(0,8.5,21.5)
  scene.add(doorLight)

  // Warm toaster / cocoa glow on the east side
  const eastWarmLight=new T.PointLight(0xffb45c,85,26,1.5)
  eastWarmLight.position.set(19,5.5,8.5)
  scene.add(eastWarmLight)

  // Frost aurora light over Freezer Citadel
  const bossLight=new T.PointLight(0x7be8ff,125,36,1.35)
  bossLight.position.set(-8.5,11.5,-19.2)
  scene.add(bossLight)

  // ===== Giant Refrigerator Shell (54 x 52) =====
  // Frosted white-ice floor tiles
  for(let i=0;i<26;i++){
    const plank=B(scene,[0xd9f1ff,0xcdeafd,0xe2f5ff][i%3],0,-.12,i*2-25,54,.24,1.98,.01)
    plank.castShadow=false
  }
  // Subtle frost floor grid lines
  for(let gx=-24;gx<=24;gx+=6){
    B(scene,0x9fd2f0,gx,.01,0,.08,.02,50,0).castShadow=false
  }

  // Interior enameled fridge walls + molded shelf rails
  const wallSpecs=[
    [0,14,-26,54,28,0],
    [0,14,26,54,28,PI],
    [-27,14,0,52,28,PI/2],
    [27,14,0,52,28,-PI/2]
  ]
  for(const [x,y,z,w,h,ry] of wallSpecs){
    const wg=G(scene,x,0,z)
    wg.rotation.y=ry
    B(wg,0x2e587d,0,y,-.22,w,h,.44,0).castShadow=false
    B(wg,0x7fc4e8,0,2.2,.05,w,4.4,.18,0).castShadow=false
    // Molded glossy shelf ridges along the fridge liner
    for(const ry2 of [4.5,11.5,18.5]){
      B(wg,0xd8f3ff,0,ry2,.22,w,.34,.44,.08).castShadow=false
    }
  }

  // Aurora frost mural & cooling vents on back wall (z = -25.6)
  makePanel(scene,0,17.2,-25.6,38,11,c=>{
    const grad=c.createLinearGradient(0,0,0,512)
    grad.addColorStop(0,'#132a4f')
    grad.addColorStop(.5,'#236591')
    grad.addColorStop(1,'#6cd6e8')
    c.fillStyle=grad
    c.fillRect(0,0,512,512)
    // Aurora ribbons
    for(let r=0;r<3;r++){
      c.strokeStyle=['rgba(120,255,220,0.42)','rgba(170,210,255,0.38)','rgba(255,212,150,0.32)'][r]
      c.lineWidth=34
      c.beginPath()
      for(let x=0;x<=512;x+=16){
        const y=130+r*75+sin(x*.018+r*1.8)*42
        if(x===0)c.moveTo(x,y);else c.lineTo(x,y)
      }
      c.stroke()
    }
    // Snowflakes
    c.fillStyle='#ffffff'
    for(let i=0;i<90;i++){
      c.beginPath()
      c.arc((i*83)%512,(i*i*47)%420,2+(i%3),0,PI*2)
      c.fill()
    }
  })

  // Giant Fridge Interior Yellow Dome Light on ceiling front
  const ceilingBulb=O(scene,glowMat(0xfff0b2),0,20.5,20,2.1,1.1,2.1)
  ceilingBulb.castShadow=false

  // Decorative Giant Fridge Props along walls (Jam jars, Condiment bottles, Egg balcony)
  const jarDefs=[
    [-25.4,15.5,0xf25c6e,'草莓酱'],
    [-25.4,21.5,0xffc34d,'蜂蜜罐'],
    [25.4,18.5,0x6bd498,'薄荷酱'],
    [25.4,22.8,0xff925c,'橙子酱']
  ]
  for(const [jx,jz,col,txt] of jarDefs){
    const jar=G(scene,jx,0,jz)
    D(jar,col,0,2.2,0,1.4,4.2)
    D(jar,0xfff3d6,0,4.55,0,1.15,.65)
    D(jar,0xd94848,0,4.9,0,1.25,.35)
    makePanel(jar,jx<0?1.45:-1.45,2.3,0,1.7,1.2,c=>{
      c.fillStyle='#fff9eb';c.fillRect(0,0,512,512)
      c.strokeStyle='#e09b52';c.lineWidth=20;c.strokeRect(20,20,472,472)
      c.fillStyle='#5c2f24';c.font='bold 116px sans-serif';c.textAlign='center'
      c.fillText(txt,256,300)
    },jx<0?PI/2:-PI/2)
  }

  // ===== Falling Snowflakes & Cold Door Mist =====
  const snowCount=150
  const snowGeo=new T.BufferGeometry()
  const snowPos=new Float32Array(snowCount*3)
  const snowSeed=[]
  for(let i=0;i<snowCount;i++){
    const x=(Math.random()-.5)*50
    const y=Math.random()*22
    const z=(Math.random()-.5)*48
    snowPos[i*3]=x;snowPos[i*3+1]=y;snowPos[i*3+2]=z
    snowSeed.push({x,y,z,sp:.7+Math.random()*1.2,ph:Math.random()*6.28})
  }
  snowGeo.setAttribute('position',new T.BufferAttribute(snowPos,3))
  const snowPoints=new T.Points(snowGeo,new T.PointsMaterial({
    color:0xffffff,size:.26,transparent:true,opacity:.85,depthWrite:false
  }))
  scene.add(snowPoints)

  // Cold mist puffs near the Fridge Door Switch
  const mistPuffs=[]
  for(let i=0;i<14;i++){
    const m=O(scene,glowMat(0xd9f7ff,.42),4.6,1.2,23.5,.55)
    m.castShadow=false
    m.visible=false
    mistPuffs.push({mesh:m,vx:0,vy:0,vz:0,age:99,life:1})
  }
  function spawnDoorMist(){
    for(const m of mistPuffs){
      m.mesh.visible=true
      m.mesh.position.set(4.6+(Math.random()-.5)*1.4,.8+Math.random()*1.6,23.8)
      m.vx=(Math.random()-.5)*3.4
      m.vy=.8+Math.random()*1.8
      m.vz=-2.8-Math.random()*3.2
      m.age=0
      m.life=1.2+Math.random()*.7
    }
  }

  // ===== SPAWN PLAZA: Fridge Door, Penguin, Cocoa Mug, Pudding Jelly, Ice Cream Bell =====
  // Giant Fridge Door Rubber Seal & Cold Mist Switch at (4.6, 0, 24.4)
  const doorFrame=G(scene,4.6,0,24.8)
  B(doorFrame,0xe8f6ff,0,5.2,0,6.4,10.4,.7,.16)
  B(doorFrame,0x7bc2e8,0,5.2,-.38,5.6,9.4,.14,.06)
  const mistSwitch=G(scene,4.6,0,23.5)
  D(mistSwitch,0xc4e8ff,0,.55,0,.7,1.1)
  const mistBtn=O(mistSwitch,glowMat(0x70e5ff),0,1.2,0,.44,.25,.44)
  addSolid(4.6,23.5,1.4,1.4,1.3)

  // Warm Cocoa Mug Station at (0, 0, 16.2)
  const cocoaMug=G(scene,0,0,16.2)
  D(cocoaMug,0xf26f63,0,1.0,0,1.2,2.0)
  D(cocoaMug,0x6b3a28,0,1.94,0,1.04,.16)
  // Mug handle
  const mugHandle=new T.Mesh(
    new T.TorusGeometry(.55,.14,10,24),
    new T.MeshStandardMaterial({color:0xf26f63})
  )
  mugHandle.position.set(1.25,1.05,0)
  cocoaMug.add(mugHandle)
  // Floating cute marshmallows on top!
  for(const [mx,mz] of [[-.35,.22],[.3,-.28],[.08,.36],[-.22,-.32]]){
    D(cocoaMug,0xfffbf0,mx,2.08,mz,.2,.22)
  }
  const cocoaGlow=O(cocoaMug,glowMat(0xffbe66,.26),0,2.35,0,1.25)
  cocoaGlow.castShadow=false
  // Rising cocoa steam wisps
  const steamWisps=[]
  for(let i=0;i<6;i++){
    const sw=O(cocoaMug,glowMat(0xfff4de,.45),sin(i*1.7)*.5,2.3+i*.4,cos(i*1.9)*.5,.22)
    sw.castShadow=false
    steamWisps.push({mesh:sw,phase:i*1.05})
  }
  addSolid(0,16.2,2.4,2.4,2.05)

  // Helper to build bouncy Strawberry Pudding Jelly Pads
  function addJellyPad(x,z,r,h,boost,col=0xff8aa6){
    const node=G(scene,x,h/2,z)
    const mat=new T.MeshStandardMaterial({
      color:col,emissive:0x661a32,emissiveIntensity:.2,
      roughness:.18,transparent:true,opacity:.88
    })
    D(node,mat,0,0,0,r,h)
    // Cream topping & cherry
    D(node,0xfff8eb,0,h/2+.05,0,r*.75,.16)
    O(node,0xe82e46,0,h/2+.3,0,.32)
    jellyPads.push({x,z,r,topY:h+.12,h,boost,node,squash:0,squashV:0})
  }
  // Plaza Strawberry Pudding Easter Egg at (-7.2, 0, 19.6)
  addJellyPad(-7.2,19.6,2.1,1.35,14.8,0xff82a3)
  // East Valley Climb Pudding at (22.2, 0, -2.5)
  addJellyPad(22.2,-2.5,2.2,1.35,16.2,0xffa366)

  // Ice Cream Truck Bell Easter Egg at (7.2, 0, 18.8)
  const creamBell=G(scene,7.2,0,18.8)
  D(creamBell,0xffd78c,0,.85,0,.8,1.7)
  // Waffle cone & pastel scoops on top
  const bellCap=G(creamBell,0,1.9,0)
  O(bellCap,0xffb3c8,-.25,.25,0,.46)
  O(bellCap,0xa8f0d8,.25,.25,.1,.44)
  O(bellCap,0xfff3b8,0,.62,-.08,.44)
  O(bellCap,glowMat(0xffef99,.32),0,.45,0,.95).castShadow=false
  addSolid(7.2,18.8,1.6,1.6,2.2)

  // Little Penguin Actor (企企)
  const penguin=buildPenguin(scene)
  penguin.root.position.set(-3.2,0,19.2)
  penguin.root.rotation.y=.5

  // ===== ZONE 11: MILK FALLS (牛奶瀑布 & 瓶盖小船) =====
  const milkRiver={minX:-24.2,maxX:-10.2,minZ:0.4,maxZ:16.8,y:.32}
  // River bed & animated creamy milk surface
  const milkMat=new T.MeshStandardMaterial({
    color:0xfffcf5,emissive:0xcfe8ff,emissiveIntensity:.18,roughness:.25
  })
  const milkSurface=B(scene,milkMat,-17.2,.16,8.6,14.2,.32,16.6,.06)
  milkSurface.castShadow=false

  // Riverbank snowy edges
  B(scene,0xdcf3ff,-9.8,.22,8.6,.9,.44,16.8,.14).castShadow=false
  B(scene,0xdcf3ff,-24.6,.22,8.6,.9,.44,16.8,.14).castShadow=false

  // Giant Milk Carton Tower pouring the Milk Waterfall!
  const carton=G(scene,-21.2,0,-2.6)
  B(carton,0xf6fbff,0,5.2,0,6.0,10.4,5.0,.18)
  B(carton,0x3c91e6,0,4.8,2.52,5.6,3.4,.08,.02)
  B(carton,0x3c91e6,0,10.8,0,6.1,1.3,5.1,.14)
  // Gable roof of milk carton
  const roof=new T.Mesh(
    new T.ConeGeometry(4.2,2.8,4),
    new T.MeshStandardMaterial({color:0x3c91e6})
  )
  roof.position.set(0,12.8,0)
  roof.rotation.y=PI/4
  carton.add(roof)
  makePanel(carton,0,7.5,2.58,4.6,2.8,c=>{
    c.fillStyle='#ffffff';c.fillRect(0,0,512,512)
    c.fillStyle='#2a7de0';c.fillRect(0,0,512,130)
    c.fillStyle='#ffffff';c.font='bold 78px sans-serif';c.textAlign='center'
    c.fillText('FRESH MILK',256,92)
    c.fillStyle='#245c9e';c.font='bold 104px sans-serif'
    c.fillText('鲜牛奶',256,310)
    c.fillStyle='#ff9a52';c.font='bold 54px sans-serif'
    c.fillText('★ 牛奶瀑布 ★',256,425)
  })
  // Milk pouring spout lip at mid-lower front of carton
  B(carton,0x3c91e6,0,5.2,2.72,2.3,.52,.55,.1)
  addSolid(-21.2,-2.6,6.1,5.1,13.5)

  // Cascading Milk Waterfall ribbons (pouring cleanly from y=5.2 spout so label above shines!)
  const fallDrops=[]
  for(let i=0;i<14;i++){
    const drop=O(scene,glowMat(0xfffef8,.92),-21.2+(i%4-1.5)*.48,.5+i*.34,.5,.44,.72,.32)
    drop.castShadow=false
    fallDrops.push({mesh:drop,y:.5+(i/14)*4.7,lane:(i%4-1.5)*.48})
  }
  // Splash foam ring at base of waterfall
  const fallFoam=O(scene,glowMat(0xffffff,.78),-21.2,.42,1.1,2.2,.45,1.8)
  fallFoam.castShadow=false

  // Sugar Cube Island in Milk River (-18.2, 0, 10.2)
  B(scene,0xfff7ea,-18.2,.45,10.2,3.4,.9,3.4,.18)
  addSolid(-18.2,10.2,3.4,3.4,.9)

  // Floating Sugar-Cube Buoys in river (fun obstacles to weave around in the boat!)
  const buoys=[[-14.6,7.6],[-19.6,13.4],[-14.2,12.0]]
  for(const [bx,bz] of buoys){
    B(scene,0xfff3de,bx,.52,bz,1.3,1.0,1.3,.16)
    addSolid(bx,bz,1.3,1.3,1.0)
  }

  // Secret Waterfall Grotto Ledge behind Milk Falls (-22.8, 0, 4.8) — holds Frozen Hidden Photo!
  B(scene,0xbce6ff,-22.8,.45,4.8,3.2,.9,3.2,.18)
  addSolid(-22.8,4.8,3.2,3.2,.9)

  const photoIce=G(scene,-22.8,1.75,4.8)
  const photoIceCube=B(photoIce,new T.MeshStandardMaterial({
    color:0x9be8ff,emissive:0x2a7fb8,emissiveIntensity:.35,
    transparent:true,opacity:.62,roughness:.12
  }),0,0,0,1.95,1.8,1.5,.16)
  photoIceCube.castShadow=false
  const photoFrame=G(photoIce,0,0,0)
  B(photoFrame,0xffd07a,0,0,0,1.45,1.15,.14,.06)
  makePanel(photoFrame,0,0,.09,1.22,.92,c=>{
    c.fillStyle='#e8f8ff';c.fillRect(0,0,512,512)
    c.fillStyle='#b5e6ff';c.fillRect(22,22,468,468)
    // Cute painted snow-cone picnic of the bears & penguin
    const pals=[[120,305,'#b88360',46],[225,290,'#ffebc0',44],[330,300,'#243456',42],[410,320,'#d99a5f',34]]
    for(const [bx,by,col,r] of pals){
      c.fillStyle=col
      c.beginPath();c.arc(bx,by,r,0,PI*2);c.fill()
      c.fillStyle='#1d1824'
      c.beginPath();c.arc(bx-11,by-4,5,0,PI*2);c.fill()
      c.beginPath();c.arc(bx+11,by-4,5,0,PI*2);c.fill()
    }
    c.fillStyle='#1f639e';c.font='bold 46px sans-serif';c.textAlign='center'
    c.fillText('❄ 冰屋野餐合影 ❄',256,112)
  })
  photoFrame.rotation.y=PI/2

  // North Milk Dock (-15.5, 0, -0.8) & Popsicle Steps up to Citadel
  B(scene,0xf5cfa0,-15.5,.45,-.8,5.6,.9,2.8,.12)
  addSolid(-15.5,-.8,5.6,2.8,.9)
  B(scene,0x9be2f5,-15.5,.9,-4.4,4.2,1.8,3.6,.18)
  addSolid(-15.5,-4.4,4.2,3.6,1.8)
  B(scene,0xb8ecff,-15.5,1.4,-8.8,4.2,2.8,4.4,.18)
  addSolid(-15.5,-8.8,4.2,4.4,2.8)

  // Rideable Giant Red Bottle-Cap Boat (瓶盖小船)
  const boat=G(scene,-11.4,.42,14.5)
  const boatShell=D(boat,0xe63c4b,0,.22,0,1.28,.44)
  D(boat,0xfff3d8,0,.4,.0,1.1,.14) // inner seat liner
  // Crimped soda-cap ridges around rim
  for(let i=0;i<16;i++){
    const a=i/16*PI*2
    B(boat,0xc92836,cos(a)*1.26,.22,sin(a)*1.26,.18,.44,.18,.04)
  }
  // Cute tiny paper straw mast & flag
  D(boat,0xffffff,0,1.15,-.72,.05,1.5)
  B(boat,0xffd75e,.36,1.62,-.72,.68,.4,.05,.02)

  // ===== ZONE 12: ICE CUBE RINK (冰块溜冰场) =====
  const rink={minX:-7.6,maxX:10.6,minZ:-3.2,maxZ:13.0,topY:.18}
  const rinkMat=new T.MeshStandardMaterial({
    color:0x96e4ff,emissive:0x1b668f,emissiveIntensity:.25,
    roughness:.08,metalness:.18
  })
  B(scene,rinkMat,1.5,.09,4.9,18.2,.18,16.2,.06).castShadow=false
  // Ice rink perimeter glowing border strips
  B(scene,0xdbf6ff,1.5,.19,13.0,18.2,.08,.35,.04).castShadow=false
  B(scene,0xdbf6ff,1.5,.19,-3.2,18.2,.08,.35,.04).castShadow=false
  B(scene,0xdbf6ff,-7.6,.19,4.9,.35,.08,16.2,.04).castShadow=false
  B(scene,0xdbf6ff,10.6,.19,4.9,.35,.08,16.2,.04).castShadow=false

  // Corner Giant Decorative Ice Cubes framing the rink
  const iceCubeMat=new T.MeshStandardMaterial({
    color:0x9ee8ff,emissive:0x2b7499,emissiveIntensity:.2,
    transparent:true,opacity:.72,roughness:.1
  })
  for(const [ix,iz] of [[-7.2,12.5],[10.2,12.5],[-7.2,-2.8],[10.2,-2.8]]){
    B(scene,iceCubeMat,ix,1.0,iz,1.7,2.0,1.7,.22)
    addSolid(ix,iz,1.7,1.7,2.0)
  }

  // Central Sculpted Ice Pedestal & Ramp (holds Frost Crystal #1!)
  B(scene,iceCubeMat,1.6,1.25,5.0,2.8,2.5,2.8,.24)
  addSolid(1.6,5.0,2.8,2.8,2.5)
  // Smooth ice ramp leading up south side of pedestal
  const rinkRamp=B(scene,0xb8f0ff,1.6,.85,7.4,2.2,.28,2.8,.08)
  rinkRamp.rotation.x=-.48

  // 3 Skating Star-Rings on the Ice Cube Rink!
  const ringCoords=[[-3.8,8.8],[6.8,9.2],[1.6,.4]]
  for(let i=0;i<ringCoords.length;i++){
    const [rx,rz]=ringCoords[i]
    const node=G(scene,rx,1.35,rz)
    const mat=new T.MeshStandardMaterial({
      color:0x80f0ff,emissive:0x2ea6d9,emissiveIntensity:.85
    })
    const torus=new T.Mesh(new T.TorusGeometry(1.15,.11,10,28),mat)
    node.add(torus)
    skateRings.push({id:i,x:rx,z:rz,node,torus,mat,lit:false})
  }

  // ===== ZONE 13: FROZEN FRIEND (冷冻的朋友 — East Toaster Valley) =====
  // Giant Frozen Ice Cube trapping 小笨笨 at (18.6, 0, 5.2)
  const frozenCenter=new T.Vector3(18.6,0,5.2)
  const frozenCube=G(scene,frozenCenter.x,1.5,frozenCenter.z)
  const frozenMat=new T.MeshStandardMaterial({
    color:0x8be4ff,emissive:0x2b85b8,emissiveIntensity:.45,
    transparent:true,opacity:.6,roughness:.08
  })
  const frozenMesh=B(frozenCube,frozenMat,0,0,0,2.7,3.0,2.7,.28)
  frozenMesh.castShadow=false
  const frozenSolid=addSolid(frozenCenter.x,frozenCenter.z,2.7,2.7,3.0,0,'frozenFriend')

  // Heat Source 1: Giant Cinnamon Toaster at (22.2, 0, 12.0)
  const toaster=G(scene,22.2,0,12.0)
  B(toaster,0xe6f2f8,0,1.2,0,3.6,2.4,2.4,.35)
  B(toaster,0x496178,0,2.35,-.35,2.6,.18,.42,.04)
  B(toaster,0x496178,0,2.35,.35,2.6,.18,.42,.04)
  // Pop-up Toast slices inside Toaster!
  const toastSlices=G(toaster,0,1.7,0)
  B(toastSlices,0xe8a452,0,0,-.35,2.2,1.6,.22,.08)
  B(toastSlices,0x9e5e24,0,.78,-.35,2.24,.16,.24,.06)
  B(toastSlices,0xe8a452,0,0,.35,2.2,1.6,.22,.08)
  B(toastSlices,0x9e5e24,0,.78,.35,2.24,.16,.24,.06)
  // Toaster lever knob on west side
  const toasterLever=G(toaster,-1.95,1.4,0)
  B(toasterLever,0xff5e4d,0,0,0,.45,.32,.68,.08)
  const toasterGlow=O(toaster,glowMat(0xffa838,.3),0,2.7,0,1.8)
  toasterGlow.visible=false
  addSolid(22.2,12.0,3.6,2.4,2.45)

  // Warm heat beam from Toaster -> Frozen Cube
  const toasterBeam=D(scene,glowMat(0xffb84d,.52),0,0,0,.22,1)
  toasterBeam.castShadow=false
  toasterBeam.visible=false
  {
    const a=new T.Vector3(21.4,2.5,11.2),b=new T.Vector3(18.6,1.6,5.2)
    toasterBeam.position.lerpVectors(a,b,.5)
    toasterBeam.scale.y=a.distanceTo(b)
    toasterBeam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize())
  }

  // Heat Source 2: Warm Reflector Lamp at (14.2, 0, 0.8)
  const reflector=G(scene,14.2,0,0.8)
  D(reflector,0xd69658,0,.9,0,.48,1.8)
  const reflectorHead=G(reflector,0,2.2,0)
  reflectorHead.rotation.y=-1.45 // Initially misaligned away from frozen friend
  D(reflectorHead,0xffd170,0,0,0,.9,.34).rotation.x=PI/2
  O(reflectorHead,glowMat(0xffe796),0,0,.22,.56,.56,.18)
  addSolid(14.2,.8,1.5,1.5,2.8)

  const reflectorBeam=D(scene,glowMat(0xffd966,.55),0,0,0,.2,1)
  reflectorBeam.castShadow=false
  reflectorBeam.visible=false
  {
    const a=new T.Vector3(14.2,2.2,.8),b=new T.Vector3(18.6,1.6,5.2)
    reflectorBeam.position.lerpVectors(a,b,.5)
    reflectorBeam.scale.y=a.distanceTo(b)
    reflectorBeam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize())
  }

  // Butter-Pat Steps climbing from East Valley up to Ice Cream Mountain Summit
  const butterSteps=[
    [22.0,4.2,-6.5,4.2,3.4,0xffe482],
    [21.8,6.4,-9.8,4.4,3.4,0xffdc6b],
    [21.2,8.6,-12.8,4.4,3.2,0xffe999]
  ]
  for(const [bx,topY,bz,w,d,col] of butterSteps){
    B(scene,col,bx,topY/2,bz,w,topY,d,.26)
    addSolid(bx,bz,w,d,topY)
  }

  // ===== ZONE 14: ICE CREAM AVALANCHE (冰激凌雪崩 — Toast Ski Slope!) =====
  // Summit Platform at x ∈ [15.0, 22.8], z ∈ [-18.0, -11.2], topY = 11.2
  B(scene,0xffd6e0,18.9,5.6,-14.6,7.8,11.2,6.8,.32)
  addSolid(18.9,-14.6,7.8,6.8,11.2)
  // Giant Decorative Swirled Ice-Cream Peak & Waffle Spire behind summit
  const peak=G(scene,21.4,11.2,-17.0)
  O(peak,0xffb3c8,0,1.2,0,2.4,1.8,2.4)
  O(peak,0xfff6e5,0,2.7,0,1.7,1.4,1.7)
  O(peak,0xe8334e,0,4.1,0,.62)
  const coneSpire=new T.Mesh(
    new T.ConeGeometry(1.4,4.2,12),
    new T.MeshStandardMaterial({color:0xd99b52})
  )
  coneSpire.position.set(-1.6,2.1,-1.1)
  coneSpire.rotation.z=.22
  peak.add(coneSpire)

  // Golden Toast Launch Arch at Summit (15.2, 11.2, -14.6)
  const skiArch=G(scene,15.2,11.2,-14.6)
  B(skiArch,0xe8a452,0,2.2,-2.9,.55,4.4,.55,.12)
  B(skiArch,0xe8a452,0,2.2,2.9,.55,4.4,.55,.12)
  B(skiArch,0xffd770,0,4.3,0,.7,1.1,6.4,.18)
  makePanel(skiArch,-.38,4.3,0,5.2,.85,c=>{
    c.fillStyle='#ffe28a';c.fillRect(0,0,512,512)
    c.fillStyle='#783c18';c.font='bold 96px sans-serif';c.textAlign='center'
    c.fillText('吐司滑雪道 ▶',256,305)
  },-PI/2)

  // Continuous Ice Cream Ski Slope surface math!
  function slopeSurfaceAt(x,z){
    if(x<-2.4||x>15.4||z<-17.8||z>-11.2)return null
    const u=clamp((x-(-2.2))/(15.2-(-2.2)),0,1)
    let y=2.8+u*(11.2-2.8)
    // Smooth rolling jump bump around x = 6.2
    const d=(x-6.2)/2.1
    y+=Math.exp(-d*d)*.82
    return {y,u}
  }

  // Build smooth visual segments of the Ice Cream Ski Slope + chocolate wafer guardrails
  const slopeSegs=18
  const slopeColors=[0xfff6ea,0xffd4df,0xc7f5e4]
  for(let i=0;i<slopeSegs;i++){
    const x0=15.2-(i/slopeSegs)*17.4
    const x1=15.2-((i+1)/slopeSegs)*17.4
    const xm=(x0+x1)/2
    const y0=slopeSurfaceAt(x0,-14.5).y
    const y1=slopeSurfaceAt(x1,-14.5).y
    const ym=(y0+y1)/2
    const dx=x0-x1,dy=y0-y1
    const len=hypot(dx,dy)+.12
    const ang=Math.atan2(dy,dx)
    const seg=B(scene,slopeColors[i%3],xm,ym-.32,-14.5,len,.64,6.4,.12)
    seg.rotation.z=ang
    // Chocolate wafer rails on north & south edges
    for(const rz of [-17.6,-11.4]){
      const rail=B(scene,0x6e422b,xm,ym+.42,rz,len,.72,.38,.08)
      rail.rotation.z=ang
    }
  }
  // Solid side walls of slope to keep player smoothly inside the ski run
  addSolid(6.5,-17.8,17.8,.6,13.5,2.5,'slopeRail')
  addSolid(6.5,-11.2,17.8,.6,13.5,2.5,'slopeRail')

  // 3 Glowing Speed Hoops along the Ice Cream Ski Slope
  const skiHoops=[]
  for(const hx of [11.6,7.0,2.0]){
    const hy=slopeSurfaceAt(hx,-14.5).y+1.65
    const hoop=new T.Mesh(
      new T.TorusGeometry(2.1,.12,10,32),
      glowMat(0xffdf78,.85)
    )
    hoop.position.set(hx,hy,-14.5)
    hoop.rotation.y=PI/2
    scene.add(hoop)
    skiHoops.push(hoop)
  }

  // 3 Rolling Ice-Cream Scoops (Avalanche hazards tumbling down the ski slope!)
  const scoopColors=[0xff7da0,0x85e8c2,0x8a5233]
  const scoopLanes=[-16.1,-14.5,-12.9]
  for(let i=0;i<3;i++){
    const node=G(scene,14.5,12,scoopLanes[i])
    O(node,scoopColors[i],0,0,0,1.08)
    // Cute colorful sprinkles on each ice-cream scoop!
    for(let k=0;k<8;k++){
      const a=k*.8
      B(node,[0xffe46b,0xffffff,0xff597b,0x78e5ff][k%4],cos(a)*1.04,sin(a*1.7)*.65,sin(a)*1.04,.22,.09,.09,.02)
    }
    scoops.push({
      node,
      x:14.8-i*5.6,
      z:scoopLanes[i],
      speed:5.2+i*.55,
      r:1.08,
      laneIdx:i
    })
  }

  // ===== ZONE 15: FRIDGE GUARDIAN (冰箱守护者 — Freezer Citadel Boss Arena) =====
  const arena={x:-8.5,y:2.8,z:-19.2}
  // Elevated Freezer Citadel Platform (x ∈ [-17.5, 0.5], z ∈ [-25.0, -12.0], topY = 2.8)
  B(scene,0xbceeff,-8.5,1.4,-18.5,18.0,2.8,13.0,.24)
  addSolid(-8.5,-18.5,18.0,13.0,2.8,0,'citadel')

  // Smooth Popsicle Bridge ramp from Ice Rink (-5.2, y=0.18, z=-3.2) up to Citadel (-5.2, y=2.8, z=-12.0)
  function bridgeSurfaceAt(x,z){
    if(x<-7.4||x>-3.0||z<-12.2||z>-3.2)return null
    const t=clamp((-3.2-z)/8.8,0,1)
    return .18+t*(2.8-.18)
  }
  const bridgeSeg=B(scene,0xffb894,-5.2,1.3,-7.6,4.2,.36,9.2,.08)
  bridgeSeg.rotation.x=.29

  // Frost Guardian (冰霜雪人守护者 · 霜霜) at (-8.5, 2.8, -19.2)
  const boss=G(scene,arena.x,arena.y,arena.z)
  O(boss,0xe8f9ff,0,1.45,0,2.15,1.75,2.15)
  O(boss,0xf2fbff,0,3.25,0,1.62,1.45,1.62)
  const bossHead=G(boss,0,4.85,0)
  O(bossHead,0xffffff,0,0,0,1.22,1.12,1.22)
  // Icicle Crown
  for(let i=0;i<6;i++){
    const a=i/6*PI*2
    const ic=new T.Mesh(
      new T.ConeGeometry(.24,.95,6),
      new T.MeshStandardMaterial({color:0x7ae2ff,emissive:0x2b8ec2,emissiveIntensity:.5})
    )
    ic.position.set(cos(a)*.85,1.18,sin(a)*.85)
    bossHead.add(ic)
  }
  // Eyes & Carrot Nose & Grumpy/Happy Brows
  const bossBrows=[]
  for(const s of [-1,1]){
    O(bossHead,0x1d2b44,s*.42,.12,1.06,.14,.16,.08)
    O(bossHead,0xffffff,s*.42-.03,.16,1.12,.045)
    const brow=B(bossHead,0x346a9c,s*.44,.38,1.08,.44,.11,.1,.03)
    brow.rotation.z=-s*.36 // grumpy by default!
    bossBrows.push(brow)
  }
  const carrot=new T.Mesh(
    new T.ConeGeometry(.19,.85,10),
    new T.MeshStandardMaterial({color:0xff7f2a})
  )
  carrot.rotation.x=PI/2
  carrot.position.set(0,-.08,1.42)
  bossHead.add(carrot)

  // Cozy Scarf shown when Guardian is warmed up & happy!
  const bossScarf=G(boss,0,4.02,0)
  const bScarfRing=new T.Mesh(
    new T.TorusGeometry(1.12,.22,10,28),
    new T.MeshStandardMaterial({color:0xf24e5e})
  )
  bScarfRing.rotation.x=PI/2
  bossScarf.add(bScarfRing)
  B(bossScarf,0xf24e5e,.68,-.55,1.08,.36,1.05,.18,.06).rotation.z=-.18
  bossScarf.visible=false

  // Chest Thermometer Core (the stuck frost gear!)
  const bossCoreMat=new T.MeshStandardMaterial({
    color:0x6ce5ff,emissive:0x2288cc,emissiveIntensity:.95
  })
  const bossCore=O(boss,bossCoreMat,0,3.25,1.52,.52,.52,.28)
  const bossShieldRings=[]
  for(let i=0;i<2;i++){
    const sr=new T.Mesh(
      new T.TorusGeometry(2.65+i*.35,.09,8,36),
      glowMat(i?0x84ecff:0xc9f4ff,.78)
    )
    sr.position.y=2.8
    sr.rotation.set(i*.6,.4,0)
    boss.add(sr)
    bossShieldRings.push(sr)
  }
  addSolid(arena.x,arena.z,3.6,3.6,6.8,2.8,'boss')

  // Expanding Frost Wave Attack Ring
  const frostWaveMesh=new T.Mesh(
    new T.TorusGeometry(1,.18,8,44),
    glowMat(0x7beeff,.88)
  )
  frostWaveMesh.rotation.x=PI/2
  frostWaveMesh.position.set(arena.x,arena.y+.36,arena.z)
  frostWaveMesh.visible=false
  scene.add(frostWaveMesh)

  // Thermostat Valves: Red Warm Valve (-1.8, 2.8, -17.5) & Blue Cold Valve (-14.6, 2.8, -17.5)
  function makeValve(x,z,color,label){
    const vg=G(scene,x,2.8,z)
    D(vg,0x7993ad,0,.85,0,.35,1.7)
    const wheel=new T.Mesh(
      new T.TorusGeometry(.78,.14,10,24),
      new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.45})
    )
    wheel.position.set(0,1.72,0)
    vg.add(wheel)
    B(vg,color,0,1.72,0,1.45,.16,.16,.04)
    B(vg,color,0,1.72,0,.16,1.45,.16,.04)
    makePanel(vg,0,2.95,0,2.1,1.05,c=>{
      c.fillStyle='#142740';c.fillRect(0,0,512,512)
      c.strokeStyle='#ffe18c';c.lineWidth=22;c.strokeRect(18,18,476,476)
      c.fillStyle='#fff6d9';c.font='bold 88px sans-serif';c.textAlign='center'
      c.fillText(label,256,292)
    })
    addSolid(x,z,1.3,1.3,4.8,2.8)
    return {group:vg,wheel}
  }
  const warmValve=makeValve(-1.8,-17.5,0xff6b4a,'暖暖 +8°')
  const coldValve=makeValve(-14.6,-17.5,0x49c6ff,'急冻 -18°')

  // 3 Frost Seals shielding the Fridge Guardian
  const sealCoords=[
    [-13.2,4.7,-21.4],
    [-8.5,5.3,-23.6],
    [-3.8,4.7,-21.4]
  ]
  for(let i=0;i<3;i++){
    const [sx,sy,sz]=sealCoords[i]
    const node=G(scene,sx,sy,sz)
    const mat=new T.MeshStandardMaterial({
      color:0x7ae8ff,emissive:0x2382c4,emissiveIntensity:.75,
      transparent:true,opacity:.85,roughness:.12
    })
    const crystal=new T.Mesh(new T.OctahedronGeometry(.95,0),mat)
    node.add(crystal)
    const core=O(node,glowMat(0xffffff),0,0,0,.36)
    core.castShadow=false
    // Tether beam to Boss
    const beam=D(scene,glowMat(0x88ebff,.6),0,0,0,.09,1)
    beam.castShadow=false
    const aPos=new T.Vector3(sx,sy,sz)
    const bPos=new T.Vector3(arena.x,arena.y+3.2,arena.z)
    beam.position.lerpVectors(aPos,bPos,.5)
    beam.scale.y=aPos.distanceTo(bPos)
    beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),bPos.clone().sub(aPos).normalize())
    seals.push({id:i,pos:aPos,baseY:sy,node,mat,core,beam,broken:false})
  }

  // ===== 3 COLLECTIBLE FROST CRYSTALS (冰晶雪花) =====
  const crystalCoords=[
    [-18.2,2.0,10.2,'牛奶瀑布的冰晶雪花'],
    [1.6,3.7,5.0,'溜冰场中央的冰晶雪花'],
    [4.4,7.6,-14.5,'冰激凌雪道上的冰晶雪花']
  ]
  for(let i=0;i<crystalCoords.length;i++){
    const [cx,cy,cz,label]=crystalCoords[i]
    const node=G(scene,cx,cy,cz)
    const mat=new T.MeshStandardMaterial({
      color:0x96f3ff,emissive:0x32b5e8,emissiveIntensity:1.0
    })
    const gem=new T.Mesh(new T.OctahedronGeometry(.48,0),mat)
    node.add(gem)
    const aura=O(node,glowMat(0xdbfaff,.3),0,0,0,.8)
    aura.castShadow=false
    frostCrystals.push({id:i,x:cx,y:cy,z:cz,baseY:cy,label,node,collected:false})
  }

  // ===== GRAPPLE HOOKS (魔法帽绳可勾挂点) =====
  function addHook(id,x,y,z,kind='swing',label='帽绳摆荡',radius=9.5){
    const node=G(scene,x,y,z)
    const core=O(node,glowMat(0xffe885),0,0,0,.32)
    core.castShadow=false
    const ring=new T.Mesh(
      new T.TorusGeometry(.56,.08,8,24),
      glowMat(kind==='boss'?0xff96c8:kind==='valve'?0xffa85c:kind==='pull'?0xffde70:0x9cf4ff,.94)
    )
    node.add(ring)
    hooks.push({id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius})
  }
  addHook('rink-top',1.6,3.8,5.0,'swing','勾住冰灯飞上中央冰台',9.2)
  addHook('toaster-lever',20.2,2.1,12.0,'toaster','用帽绳按下吐司烤炉开关',8.5)
  addHook('reflector-pull',14.2,2.6,.8,'reflector','用帽绳转正暖光反光镜',8.5)
  addHook('butter-climb',18.2,12.0,-11.8,'swing','飞上冰激凌雪山起点',11.5)
  addHook('milk-cliff',-14.2,4.4,-10.5,'swing','荡上冷冻城堡高台',10.5)
  addHook('warm-valve',-1.8,4.6,-17.5,'valve','拉动红暖阀升温 (+8°C)',9.5)
  addHook('cold-valve',-14.6,4.6,-17.5,'coldvalve','拉动蓝冷阀急冻牛奶河',9.5)
  seals.forEach((s,i)=>{
    addHook('seal-'+i,s.pos.x,s.pos.y,s.pos.z,'seal','趁暖流扯碎冰封封印！',9.5)
    hooks.at(-1).active=false
  })
  addHook('boss-gear',arena.x,arena.y+3.3,arena.z+1.6,'boss','拉出卡住的冰齿轮，温暖守护者！',10.0)
  hooks.at(-1).active=false

  // ===== World State & Dynamic Update =====
  let warmTimer=0       // >0 means Warm Mode (+8°C) active in Citadel!
  let riverFrozen=false // Blue Cold Valve freezes the Milk River into skateable ice!
  let toasterOn=false
  let reflectorAligned=false
  let friendFreed=false
  let bossDefeated=false
  let waveTimer=3.5
  let waveRadius=-1

  function setToasterOn(v){
    toasterOn=v
    toasterGlow.visible=v
    toasterBeam.visible=v&&!friendFreed
    const h=hooks.find(k=>k.id==='toaster-lever')
    if(h&&v){h.active=false;h.node.visible=false}
  }
  function setReflectorAligned(v){
    reflectorAligned=v
    reflectorBeam.visible=v&&!friendFreed
    const h=hooks.find(k=>k.id==='reflector-pull')
    if(h&&v){h.active=false;h.node.visible=false}
  }
  function setFriendFreed(v){
    friendFreed=v
    frozenCube.visible=!v
    toasterBeam.visible=toasterOn&&!v
    reflectorBeam.visible=reflectorAligned&&!v
    if(v){
      frozenSolid.min.set(999,999,999)
      frozenSolid.max.set(999,999,999)
    }
  }
  function setPhotoFreed(){
    photoIce.visible=false
  }
  function triggerWarmMode(duration=14){
    warmTimer=duration
    riverFrozen=false
  }
  function triggerColdFreeze(){
    warmTimer=0
    riverFrozen=true
  }
  function setBossDefeated(){
    bossDefeated=true
    bossScarf.visible=true
    frostWaveMesh.visible=false
    waveRadius=-1
    bossBrows[0].rotation.z=.22
    bossBrows[1].rotation.z=-.22
    bossCoreMat.color.set(0xffd970)
    bossCoreMat.emissive.set(0xff9b26)
    bossShieldRings.forEach(r=>r.visible=false)
    seals.forEach(s=>{s.broken=true;s.node.visible=false;s.beam.visible=false})
  }

  function triggerJellySquash(j,strength=1){
    j.squashV=-5.6*strength
  }

  function rinkRampSurfaceAt(x,z){
    if(abs(x-1.6)>1.15||z<6.0||z>8.8)return null
    const t=clamp((8.8-z)/2.8,0,1)
    return .18+t*2.15
  }

  function updateWorld(time,dt,bellPlaying,playerPos){
    // Falling snowflakes
    const arr=snowGeo.attributes.position.array
    for(let i=0;i<snowCount;i++){
      const s=snowSeed[i]
      s.y-=dt*(1.1+s.sp*.7)
      if(s.y<0)s.y=22
      arr[i*3]=s.x+sin(time*s.sp+s.ph)*.85
      arr[i*3+1]=s.y
      arr[i*3+2]=s.z+cos(time*s.sp*.7+s.ph)*.85
    }
    snowGeo.attributes.position.needsUpdate=true

    // Cold door mist puffs
    for(const m of mistPuffs){
      if(!m.mesh.visible)continue
      m.age+=dt
      if(m.age>=m.life){m.mesh.visible=false;continue}
      m.mesh.position.x+=m.vx*dt
      m.mesh.position.y+=m.vy*dt
      m.mesh.position.z+=m.vz*dt
      const s=.6+m.age*1.4
      m.mesh.scale.setScalar(s)
    }

    // Cocoa steam wisps
    for(const sw of steamWisps){
      const cyc=(time*.55+sw.phase)%1
      sw.mesh.position.y=2.2+cyc*2.2
      sw.mesh.position.x=sin(time*2+sw.phase*3)*.45
      sw.mesh.scale.setScalar(.24*(1-cyc*.6))
    }

    // Milk Waterfall cascade animation
    for(const d of fallDrops){
      if(!riverFrozen){
        d.y-=dt*5.8
        if(d.y<.4)d.y=5.1
      }
      d.mesh.position.set(-21.2+d.lane,d.y,.45+sin(d.y*.6)*.1)
      d.mesh.scale.setScalar(riverFrozen?.92:1+.14*sin(time*8+d.y))
    }
    fallFoam.scale.set(1+.12*sin(time*5),1,1+.12*cos(time*5))
    milkMat.color.set(riverFrozen?0xb6ecff:0xfffcf5)
    milkMat.roughness=riverFrozen?.08:.28

    // Ice Cream Bell animation
    if(bellPlaying){
      bellCap.rotation.y+=dt*4.5
      bellCap.position.y=1.95+sin(time*9)*.12
    }

    // Pudding Jelly squash physics
    for(const j of jellyPads){
      const f=-j.squash*46-j.squashV*6.4
      j.squashV+=f*dt
      j.squash+=j.squashV*dt
      const sy=clamp(1+j.squash,.56,1.28)
      const sxz=1-(sy-1)*.42
      j.node.scale.set(sxz,sy,sxz)
      j.node.position.y=j.h/2+(sy-1)*j.h*.4
    }

    // Toaster slices pop animation & reflector alignment lerp
    const targetToastY=toasterOn?2.85:1.65
    toastSlices.position.y=T.MathUtils.damp(toastSlices.position.y,targetToastY,9,dt)
    toasterLever.position.y=T.MathUtils.damp(toasterLever.position.y,toasterOn?.75:1.45,10,dt)
    const targetRefYaw=reflectorAligned?.78:-1.45
    reflectorHead.rotation.y=T.MathUtils.damp(reflectorHead.rotation.y,targetRefYaw,7,dt)

    // Skating rings spin
    for(const r of skateRings){
      r.torus.rotation.y=time*(r.lit?3.2:1.6)+r.id
      r.mat.color.set(r.lit?0xffe46e:0x80f0ff)
      r.mat.emissive.set(r.lit?0xff9c24:0x2ea6d9)
    }

    // Rolling Ice Cream Scoops on Ski Slope
    for(const sc of scoops){
      sc.x-=sc.speed*dt
      if(sc.x<-2.2){
        sc.x=15.0
        sc.laneIdx=(sc.laneIdx+1)%3
        sc.z=scoopLanes[sc.laneIdx]
      }
      const surf=slopeSurfaceAt(sc.x,sc.z)
      const sy=surf?surf.y+sc.r:.8
      sc.node.position.set(sc.x,sy,sc.z)
      sc.node.rotation.z+=dt*4.6
      sc.node.rotation.x+=dt*1.3
    }

    // Ski speed hoops shimmer
    skiHoops.forEach((h,i)=>{h.scale.setScalar(1+.04*sin(time*4+i))})

    // Temperature Mode & Boss Arena updates
    if(warmTimer>0&&!bossDefeated){
      warmTimer=max(0,warmTimer-dt)
    }
    const isWarm=warmTimer>0
    const targetBg=bossDefeated?dawnBg:isWarm?warmBg:coldBg
    scene.background.lerp(targetBg,1-Math.exp(-3.5*dt))
    scene.fog.color.copy(scene.background)
    bossLight.color.lerp(new T.Color(bossDefeated?0xffdfa8:isWarm?0xffb259:0x7be8ff),1-Math.exp(-4*dt))
    warmValve.wheel.rotation.z+=dt*(isWarm?4.5:.4)
    coldValve.wheel.rotation.z-=dt*(riverFrozen?4.2:.4)

    // Frost Seals & Boss Core hook activation
    let remainingSeals=0
    for(const s of seals){
      s.node.visible=!s.broken
      s.beam.visible=!s.broken
      const h=hooks.find(k=>k.id==='seal-'+s.id)
      if(!s.broken){
        remainingSeals++
        s.pos.y=s.baseY+sin(time*2.6+s.id*2)*.26
        s.node.position.y=s.pos.y
        s.node.rotation.y=time*(isWarm?3.4:1.2)
        s.mat.color.set(isWarm?0xffc452:0x7ae8ff)
        s.mat.emissive.set(isWarm?0xe86b1c:0x2382c4)
        if(h){
          h.active=isWarm
          h.pos.copy(s.pos)
          h.node.position.copy(s.pos)
        }
      }else if(h){
        h.active=false
      }
    }
    const bossHook=hooks.find(k=>k.id==='boss-gear')
    if(bossHook)bossHook.active=!bossDefeated&&remainingSeals===0

    // Boss idle & Frost Wave ring attack (only when cold & player is in Citadel!)
    if(!bossDefeated){
      bossHead.rotation.y=sin(time*1.4)*.24
      bossShieldRings.forEach((r,i)=>{
        r.rotation.x+=dt*(.8+i*.35)*(remainingSeals===0?2.6:1)
        r.rotation.y+=dt*(1.1-i*.25)
      })
      const playerInArena=playerPos&&hypot(playerPos.x-arena.x,playerPos.z-arena.z)<11.5&&playerPos.y>2.0
      if(!isWarm&&playerInArena){
        waveTimer-=dt
        if(waveTimer<=0&&waveRadius<0){
          waveRadius=2.1
          waveTimer=5.2
          frostWaveMesh.visible=true
        }
      }
      if(waveRadius>0){
        waveRadius+=dt*5.8
        frostWaveMesh.scale.setScalar(waveRadius)
        if(waveRadius>10.2){
          waveRadius=-1
          frostWaveMesh.visible=false
        }
      }
    }else{
      bossHead.rotation.y=sin(time*2.4)*.28
      boss.position.y=arena.y+abs(sin(time*3.2))*.18
    }

    // Grapple hooks spin
    for(const h of hooks){
      h.node.visible=h.active
      if(h.active){
        h.ring.rotation.y=time*2.2
        h.ring.rotation.x=sin(time*1.7)*.5
      }
    }

    // Frost Crystals bobbing
    for(const fc of frostCrystals){
      fc.node.visible=!fc.collected
      if(!fc.collected){
        fc.node.position.y=fc.baseY+sin(time*3.1+fc.id)*.24
        fc.node.rotation.y=time*2.5
      }
    }

    // Hidden photo ice bob
    if(photoIce.visible){
      photoFrame.rotation.y=PI/2+sin(time*1.5)*.16
    }

    return {isWarm,warmTimer,riverFrozen,waveRadius,remainingSeals}
  }

  return {
    solids,jellyPads,hooks,skateRings,frostCrystals,scoops,seals,
    milkRiver,rink,arena,frozenCenter,
    boat,penguin,photoIce,frozenCube,frozenMesh,cocoaMug,mistSwitch,creamBell,
    slopeSurfaceAt,bridgeSurfaceAt,rinkRampSurfaceAt,
    spawnDoorMist,triggerJellySquash,setToasterOn,setReflectorAligned,
    setFriendFreed,setPhotoFreed,triggerWarmMode,triggerColdFreeze,setBossDefeated,
    updateWorld,
    get warmTimer(){return warmTimer},
    get riverFrozen(){return riverFrozen},
    get toasterOn(){return toasterOn},
    get reflectorAligned(){return reflectorAligned},
    get friendFreed(){return friendFreed},
    get bossDefeated(){return bossDefeated},
    get waveRadius(){return waveRadius}
  }
}
