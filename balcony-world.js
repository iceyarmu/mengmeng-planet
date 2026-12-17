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

// Custom adorable 3D Giant Orange House-Cat (橘猫大王 — Playfully paw-boops Mengmeng!)
function buildOrangeCat(parent){
  const root=G(parent)
  O(root,0xf09b4a,0,.9,0,1.45,1.0,1.85) // plump sleepy curled body
  O(root,0xffe8c4,0,.78,.95,.85,.65,.85) // cream chest
  // Stripes
  for(let i=-1;i<=1;i++)B(root,0xc96c24,0,1.72,i*.55,1.5,.16,.28,.06)
  // Head & ears
  const head=G(root,0,1.65,1.45)
  O(head,0xf09b4a,0,0,0,.95,.82,.85)
  for(const s of [-1,1]){
    const ear=new T.Mesh(new T.ConeGeometry(.28,.56,4),new T.MeshStandardMaterial({color:0xf09b4a}))
    ear.position.set(s*.55,.72,0);ear.rotation.z=-s*.22
    head.add(ear)
    O(head,0x241a24,s*.32,.1,.75,.11,.06,.05) // sleepy squinting eyes
  }
  O(head,0xff8298,0,-.1,.85,.12,.08,.06)
  // Big swiping paw!
  const paw=G(root,1.05,.65,1.45)
  O(paw,0xffe8c4,0,0,.45,.42,.32,.68)
  let boopAnim=0
  function triggerBoop(){boopAnim=1}
  function update(time,dt){
    if(boopAnim>0)boopAnim=max(0,boopAnim-dt*2.8)
    paw.rotation.y=-sin(boopAnim*PI)*1.45
    paw.position.x=1.05+sin(boopAnim*PI)*.55
    head.rotation.z=sin(time*1.5)*.08
  }
  return {root,triggerBoop,update}
}

// Custom adorable 3D Balcony Cat Companion (小猫 · 露露 — rescued at Sun Gazebo!)
function buildMiniCat(parent){
  const root=G(parent)
  const pivot=G(root,0,.55,0)
  O(pivot,0xfffbf2,0,0,0,.38,.44,.32)
  O(pivot,0xff9e5e,.15,.1,-.08,.22,.22,.22) // calico patch
  const head=G(pivot,0,.54,.02)
  O(head,0xfffbf2,0,0,0,.38,.34,.35)
  for(const s of [-1,1]){
    const ear=new T.Mesh(new T.ConeGeometry(.13,.26,4),new T.MeshStandardMaterial({color:s>0?0xff9e5e:0x4a4052}))
    ear.position.set(s*.22,.32,0);ear.rotation.z=-s*.22
    head.add(ear)
    O(head,0x221a28,s*.14,.04,.31,.055,.065,.035)
    O(head,0xffffff,s*.14-.015,.06,.34,.018)
  }
  O(head,0xff829c,0,-.05,.35,.05,.035,.03)
  const tail=G(pivot,0,-.1,-.3)
  O(tail,0xff9e5e,0,.18,-.16,.07,.3,.07).rotation.x=-.6
  function animate(time,cheer=false){
    pivot.position.y=.55+abs(sin(time*(cheer?8:3)))*(cheer?.2:.04)
    tail.rotation.z=sin(time*4.5)*.38
    head.rotation.y=sin(time*1.8)*.2
  }
  return {root,animate}
}

export function buildBalconyWorld(scene){
  const solids=[]
  const hooks=[]
  const mushrooms=[]
  const vines=[]         // Climbable ivy vines!
  const windStreams=[]   // Swirling dandelion wind currents!
  const raindrops=[]     // Giant rainstorm droplets with warning target rings!
  const leafShelters=[]  // Sheltering giant lotus leaves!
  const swayPlanks=[]    // Swaying bamboo bridges in storm!
  const dewdrops=[]      // 3 collectible crystal dewdrops
  const vineKnots=[]     // 3 storm vine knots tangling the Sun Windchime

  function addSolid(x,z,w,d,h,low=0,tag=''){
    const box=new T.Box3(
      new T.Vector3(x-w/2,low,z-d/2),
      new T.Vector3(x+w/2,h,z+d/2)
    )
    box.tag=tag
    solids.push(box)
    return box
  }

  // ===== Dynamic Sunlit -> Rainstorm -> Golden Rainbow Atmosphere! =====
  const sunBg=new T.Color(0x6ec9e8)
  const stormBg=new T.Color(0x283659)
  const rainbowBg=new T.Color(0x74d4f0)
  scene.background=sunBg.clone()
  scene.fog=new T.FogExp2(0x88dcf2,.0075)

  const hemi=new T.HemisphereLight(0xfff9e2,0x78b86c,1.65)
  scene.add(hemi)

  const sunLight=new T.DirectionalLight(0xfff0c4,1.9)
  sunLight.position.set(18,34,18)
  sunLight.castShadow=true
  sunLight.shadow.mapSize.set(2048,2048)
  Object.assign(sunLight.shadow.camera,{left:-32,right:32,top:30,bottom:-30,far:96})
  sunLight.shadow.normalBias=.03
  sunLight.shadow.bias=-.0002
  scene.add(sunLight)

  const canopyGlow=new T.PointLight(0xffe68c,90,34,1.4)
  canopyGlow.position.set(4,12,14)
  scene.add(canopyGlow)

  // ===== Sunlit Balcony Stone Deck & Open Sky Horizon (54 x 52) =====
  for(let i=0;i<26;i++){
    B(scene,[0xd9caa8,0xd1c19d,0xe2d4b5][i%3],0,-.12,i*2-25,54,.24,1.98,.01).castShadow=false
  }
  // Lush green moss & clover garden patches across deck
  for(const [mx,mz,w,d] of [[-12,10,16,16],[14,8,14,16],[-2,-6,18,16]]){
    B(scene,0x67b863,mx,.02,mz,w,.04,d,.02).castShadow=false
  }

  // Iron Balcony Railings along West, North, and East edges — open to the wide sky!
  for(let x=-25;x<=25;x+=2.6){
    B(scene,0x3a524c,x,1.6,-25.6,.18,3.2,.18,0).castShadow=false
  }
  B(scene,0x3a524c,0,3.2,-25.6,52,.22,.26,0).castShadow=false
  for(let z=-24;z<=24;z+=2.8){
    B(scene,0x3a524c,-26.6,1.6,z,.18,3.2,.18,0).castShadow=false
    B(scene,0x3a524c,26.6,1.6,z,.18,3.2,.18,0).castShadow=false
  }
  B(scene,0x3a524c,-26.6,3.2,0,.26,.22,50,0).castShadow=false
  B(scene,0x3a524c,26.6,3.2,0,.26,.22,50,0).castShadow=false

  // Expansive Painted Sky & Distant Hills Panorama Backdrop ("原来外面的世界这么大")
  makePanel(scene,0,16,-27.2,110,32,c=>{
    const g=c.createLinearGradient(0,0,0,512)
    g.addColorStop(0,'#4eb5e8');g.addColorStop(.55,'#9ee4f5');g.addColorStop(1,'#fff2c7')
    c.fillStyle=g;c.fillRect(0,0,512,512)
    // Bright glowing sun & fluffy clouds
    c.fillStyle='rgba(255,248,200,0.85)';c.beginPath();c.arc(390,110,58,0,PI*2);c.fill()
    c.fillStyle='rgba(255,255,255,0.8)'
    for(let i=0;i<7;i++){
      c.beginPath();c.ellipse(55+i*76,170+sin(i*1.8)*35,62,26,0,0,PI*2);c.fill()
    }
    // Distant emerald rolling hills & pastel rooftops!
    c.fillStyle='#6fc288'
    c.beginPath();c.moveTo(0,512);c.quadraticCurveTo(130,310,270,390);c.quadraticCurveTo(400,300,512,380);c.lineTo(512,512);c.fill()
    c.fillStyle='#4da876'
    c.beginPath();c.moveTo(0,512);c.quadraticCurveTo(180,380,340,430);c.quadraticCurveTo(440,390,512,440);c.lineTo(512,512);c.fill()
  })

  // Giant 7-Color 3D Rainbow Arc across the Balcony Sky (blooms on victory!)
  const rainbowGroup=G(scene,0,4,-24.5)
  const rbCols=[0xff5c6c,0xffa64d,0xffe45c,0x64d68c,0x5cc4ff,0x7888ff,0xc47cff]
  rbCols.forEach((col,i)=>{
    const arc=new T.Mesh(
      new T.TorusGeometry(22-i*.75,.42,8,48,PI),
      glowMat(col,.85)
    )
    rainbowGroup.add(arc)
  })
  rainbowGroup.visible=false

  // Floating Golden Pollen Motes
  const pollenCount=130
  const pollenGeo=new T.BufferGeometry()
  const pollenPos=new Float32Array(pollenCount*3)
  const pollenSeed=[]
  for(let i=0;i<pollenCount;i++){
    const x=(Math.random()-.5)*48,y=1+Math.random()*19,z=(Math.random()-.5)*46
    pollenPos[i*3]=x;pollenPos[i*3+1]=y;pollenPos[i*3+2]=z
    pollenSeed.push({x,y,z,sp:.5+Math.random()*.9,ph:Math.random()*6.28})
  }
  pollenGeo.setAttribute('position',new T.BufferAttribute(pollenPos,3))
  scene.add(new T.Points(pollenGeo,new T.PointsMaterial({
    color:0xfff08a,size:.25,transparent:true,opacity:.85,depthWrite:false
  })))

  // ===== SPAWN GARDEN DECK & EASTER EGGS =====
  // 1) Sleepy Giant Orange House-Cat at (8.5, 0, 20.2) — Paw-Boop Easter Egg!
  const orangeCat=buildOrangeCat(scene)
  orangeCat.root.position.set(8.5,0,20.2)
  orangeCat.root.rotation.y=-.5
  addSolid(8.5,20.2,2.8,3.2,2.2)

  // 2) Green Watering Can Rainbow Mist at (15.5, 0, 17.5)
  const waterCan=G(scene,15.5,0,17.5)
  D(waterCan,0x49b87c,0,1.2,0,1.35,2.4)
  D(waterCan,0x68d49a,-1.55,1.65,0,.22,2.4).rotation.z=.85
  D(waterCan,0xffe478,-2.45,2.4,0,.48,.22).rotation.z=.85
  const miniRainbow=new T.Mesh(new T.TorusGeometry(1.7,.16,8,24,PI),glowMat(0xffd97d,.82))
  miniRainbow.position.set(-3.4,1.2,0)
  miniRainbow.visible=false
  waterCan.add(miniRainbow)
  addSolid(15.5,17.5,2.8,2.8,2.5)

  // 3) Bamboo Porch Windchime at (3.2, 0, 22.8)
  const porchChime=G(scene,3.2,0,22.8)
  D(porchChime,0x8c6239,0,2.2,0,.16,4.4)
  B(porchChime,0xa67646,0,4.3,0,2.0,.18,.18,.04)
  const chimeTubes=[]
  for(let i=-2;i<=2;i++){
    const t=D(porchChime,i%2?0xffe478:0xa6e8b8,i*.36,3.4,0,.09,1.2+abs(i)*.18)
    chimeTubes.push(t)
  }
  addSolid(3.2,22.8,1.2,1.2,4.4)

  // Helper for Bouncy Spotted Forest Mushrooms
  function addMushroom(x,z,r,h,boost,col=0xf05264){
    const node=G(scene,x,0,z)
    D(node,0xfff3de,0,h/2,0,r*.42,h)
    O(node,col,0,h,0,r,.65,r)
    for(let i=0;i<6;i++){
      const a=i/6*PI*2
      O(node,0xffffff,cos(a)*r*.58,h+.32,sin(a)*r*.58,.24,.12,.24)
    }
    mushrooms.push({x,z,r,topY:h+.55,boost,node,squash:0,squashV:0})
  }
  // Easter Egg 4 & Climb Mushroom at (-11.5, 0, 16.5) & East Climb Mushroom at (12.0, 0, 11.8)
  addMushroom(-11.5,16.5,1.8,1.2,15.5,0xf25264)
  addMushroom(12.0,11.8,1.9,1.2,16.0,0xff825c)

  // ===== ZONE 31: GIANT TERRACOTTA FLOWERPOTS & CLIMBABLE VINES (巨大的花盆!) =====
  function addPlanter(x,z,r,h,leafCol=0x48b068){
    D(scene,0xd47148,x,h/2,z,r,h)
    D(scene,0xe08256,x,h-.25,z,r+.26,.55)
    D(scene,0x5c3e2b,x,h-.05,z,r-.15,.16)
    // Lush giant monstera leaves ringing rim!
    for(let i=0;i<6;i++){
      const a=i/6*PI*2
      const lf=G(scene,x+cos(a)*(r-.2),h+.4,z+sin(a)*(r-.2))
      lf.rotation.y=-a
      O(lf,leafCol,.8,.3,0,1.2,.18,.8).rotation.z=.35
    }
    addSolid(x,z,r*1.92,r*1.92,h+.08)
  }
  addPlanter(-14.8,8.5,3.6,5.2,0x3da862)
  addPlanter(-19.5,2.5,3.2,7.4,0x52c478)
  addPlanter(17.5,9.5,3.4,4.8,0x4ab86c)
  addPlanter(18.2,3.5,3.8,9.8,0x3ea868) // Dandelion Launch Cliff!

  // Climbable Ivy Vine Ladders hanging down Terracotta Planters!
  function addVine(x,z,minY,maxY){
    const vg=G(scene,x,0,z)
    for(let y=minY;y<=maxY;y+=.75){
      O(vg,0x49bf68,sin(y*2)*.22,y,0,.22,.42,.18)
      O(vg,0x7ce08c,cos(y*2)*.38,y+.15,.18,.32,.14,.22)
    }
    vines.push({x,z,minY,maxY})
  }
  addVine(-14.8,12.2,0,5.2) // Climb straight up Terracotta Pot #1!
  addVine(17.5,13.0,0,4.8)  // Climb straight up East Succulent Pot!
  addVine(18.2,7.4,4.4,9.8) // Climb straight up to Dandelion Launch Cliff!

  // ===== ZONE 32: SNAIL EXPRESS (蜗牛快递!) =====
  const snail=G(scene,-6.5,0,14.2)
  // Soft mint-cream snail body & smiling antennae
  O(snail,0xf7e6be,0,.55,.25,.82,.55,1.85)
  for(const s of [-1,1]){
    D(snail,0xf7e6be,s*.28,1.2,1.65,.07,.85).rotation.x=.35
    O(snail,0x241c28,s*.32,1.58,1.82,.11)
  }
  // Glowing golden-spiral terracotta shell with postman saddle!
  const shell=new T.Mesh(
    new T.TorusGeometry(.95,.55,12,24),
    new T.MeshStandardMaterial({color:0xd98042,emissive:0x663010,emissiveIntensity:.25})
  )
  shell.position.set(0,1.42,-.25)
  shell.rotation.y=PI/2
  snail.add(shell)
  // Green postman cap on snail head!
  B(snail,0x44a86c,0,1.15,1.25,.62,.24,.68,.06)

  // Lily-Pad Postbox at (-5.5, 0, -2.5) — deliver Snail Express parcel here to bloom Lotus Bridge!
  const postbox=G(scene,-5.5,0,-2.5)
  D(postbox,0x429e65,0,1.1,0,.45,2.2)
  B(postbox,0x52c47c,0,2.25,0,1.3,1.0,1.6,.18)
  B(postbox,0xffd75e,0,2.45,.82,.8,.22,.1,.04)
  addSolid(-5.5,-2.5,1.5,1.5,2.8)

  // Giant Blooming Lotus Bridge unlocked by Snail Express delivery (connects -5.5,-2.5 -> Gazebo -9.0,-12.5)!
  const lotusBridge=G(scene,-7.2,0,-7.6)
  const lotusPads=[
    {x:-6.2,y:2.4,z:-5.6,r:2.4},
    {x:-7.8,y:4.8,z:-8.4,r:2.4},
    {x:-8.8,y:6.6,z:-11.0,r:2.5}
  ]
  const lotusSolids=[]
  for(const lp of lotusPads){
    D(lotusBridge,0x57c478,lp.x-(-7.2),lp.y-.15,lp.z-(-7.6),lp.r,.32)
    O(lotusBridge,0xffa6c4,lp.x-(-7.2),lp.y+.18,lp.z-(-7.6),.65,.32,.65)
    const s=addSolid(lp.x,lp.z,lp.r*1.8,lp.r*1.8,lp.y,lp.y-.4,'lotus')
    s.min.set(999,999,999);s.max.set(999,999,999)
    lotusSolids.push({s,lp})
  }
  lotusBridge.visible=false

  // ===== ZONE 33: DANDELION JOURNEY (蒲公英的旅行 — Wind Currents & Birdhouse Secret!) =====
  // Giant Fluffy Dandelion Stem on East Cliff (18.2, 9.8, 3.5)
  D(scene,0x5eb868,19.8,11.6,2.2,.22,3.6)
  O(scene,glowMat(0xffffff,.78),19.8,13.6,2.2,1.15).castShadow=false

  // Hidden Birdhouse Ledge at (23.0, 7.6, -2.5) — holds Hidden Family Photo!
  B(scene,0xd69658,22.8,3.8,-2.5,4.2,7.6,4.8,.18)
  addSolid(22.8,-2.5,4.2,4.8,7.6)
  const photoFrame=G(scene,23.2,8.7,-2.5)
  B(photoFrame,0xffd07a,0,0,0,1.65,1.25,.16,.06)
  makePanel(photoFrame,0,0,.1,1.38,1.0,c=>{
    c.fillStyle='#e8f8ff';c.fillRect(0,0,512,512)
    c.fillStyle='#b8f0c4';c.fillRect(24,24,464,464)
    c.fillStyle='#ffe46b';c.beginPath();c.arc(390,110,48,0,PI*2);c.fill()
    const pals=[[150,310,'#b88360',48],[265,295,'#fffbf2',44],[375,315,'#d98042',42]]
    for(const [bx,by,col,r] of pals){
      c.fillStyle=col;c.beginPath();c.arc(bx,by,r,0,PI*2);c.fill()
      c.fillStyle='#241c28'
      c.beginPath();c.arc(bx-11,by-4,5,0,PI*2);c.fill()
      c.beginPath();c.arc(bx+11,by-4,5,0,PI*2);c.fill()
    }
    c.fillStyle='#2b6e44';c.font='bold 44px sans-serif';c.textAlign='center'
    c.fillText('☀ 阳台阳光野餐 ☀',256,112)
  })
  photoFrame.rotation.y=-PI/2

  // 2 Swirling Golden Wind Streams carrying Dandelion Gliders Northward across the garden!
  function addWindStream(x,y,z,vx,vy,vz,r){
    const wg=G(scene,x,y,z)
    const ribbons=[]
    for(let i=0;i<10;i++){
      const m=O(wg,glowMat(i%2?0xfff6b8:0xc8ffea,.75),0,0,0,.16)
      m.castShadow=false
      ribbons.push({mesh:m,t:i/10,a:i*1.3})
    }
    windStreams.push({x,y,z,vx,vy,vz,r,ribbons})
  }
  addWindStream(16.0,9.2,-4.5, -.8,2.6,-6.5, 4.6) // Carries from Dandelion Cliff -> Rainstorm Terrace!
  addWindStream(10.5,6.8,-10.5, -4.2,2.8,-3.5, 4.2) // Carries from Rainstorm Terrace -> Gazebo!

  // ===== ZONE 34: SUDDEN RAINSTORM (突如其来的暴雨 — Raindrops & Leaf Shelters!) =====
  // Raised Rainstorm Garden Terrace (12.8, 0, -16.5, topY = 6.2)
  B(scene,0x5c806c,12.8,3.1,-16.5,14.8,6.2,10.8,.22)
  addSolid(12.8,-16.5,14.8,10.8,6.2)

  // 3 Giant Sheltering Lotus Leaf Canopies on the Rainstorm Terrace!
  for(const [lx,lz] of [[16.5,-13.5],[12.5,-17.8],[8.2,-14.8]]){
    const lg=G(scene,lx,6.2,lz)
    D(lg,0x489e64,0,1.65,0,.22,3.3)
    D(lg,0x58c474,0,3.3,0,2.3,.24)
    leafShelters.push({x:lx,z:lz,r:2.35})
  }

  // 5 Giant Falling Shimmering Raindrops with glowing Ground Target Rings!
  for(let i=0;i<5;i++){
    const rx=7.2+(i%3)*4.8,rz=-13.2-Math.floor(i/3)*4.6
    const drop=O(scene,new T.MeshStandardMaterial({color:0x8ef2ff,emissive:0x3298d9,emissiveIntensity:.6,transparent:true,opacity:.85}),rx,16+i*2.5,rz,.62,.95,.62)
    drop.castShadow=false
    const ring=new T.Mesh(new T.TorusGeometry(1.1,.1,8,24),glowMat(0x9ef4ff,.82))
    ring.rotation.x=PI/2
    ring.position.set(rx,6.3,rz)
    scene.add(ring)
    raindrops.push({mesh:drop,ring,x:rx,z:rz,y:16+i*2.5,speed:7.2+i*.5})
  }

  // ===== ZONE 35: STORMY NIGHT ESCAPE (风暴之夜 — Swaying Bamboo & Sun Windchime Finale!) =====
  // 3 Swaying Bamboo Bridges connecting Rainstorm Terrace (x=5.4, y=6.2) -> Sun Gazebo (x=-0.5, y=7.4)!
  for(let i=0;i<3;i++){
    const px=4.0-i*1.9,py=6.5+i*.35,pz=-16.5
    const node=G(scene,px,py,pz)
    B(node,0x78c468,0,-.15,0,1.9,.32,4.4,.1)
    swayPlanks.push({node,x:px,y:py,z:pz,w:2.0,d:4.4,phase:i*1.4,baseY:py})
  }

  const arena={x:-9.5,y:7.4,z:-18.5}
  // Balcony Sun Gazebo Deck (x ∈ [-18.5, -.5], z ∈ [-24.5, -12.0], topY = 7.4)
  B(scene,0x91b878,-9.5,3.7,-18.2,18.0,7.4,12.5,.24)
  addSolid(-9.5,-18.2,18.0,12.5,7.4,0,'sunGazebo')

  // Golden Sun Windchime Tower at (-9.5, 7.4, -18.5)
  const sunChime=G(scene,arena.x,arena.y,arena.z)
  for(const sx of [-1.8,1.8])D(sunChime,0xb88048,sx,2.8,0,.22,5.6)
  B(sunChime,0xd49654,0,5.6,0,4.8,.36,.52,.1)
  const sunDisc=D(sunChime,new T.MeshStandardMaterial({color:0xffdc5c,emissive:0xe69818,emissiveIntensity:.85}),0,4.2,0,1.05,.24)
  sunDisc.rotation.x=PI/2
  const sunPillarTubes=[]
  for(let i=-2;i<=2;i++){
    const tb=D(sunChime,0xffe885,i*.55,2.6,0,.14,1.9)
    sunPillarTubes.push(tb)
  }
  addSolid(arena.x,arena.z,3.6,1.2,arena.y+5.8,arena.y,'sunChime')

  // Balcony Cat Pal (小猫 · 露露) waiting beside the Sun Windchime!
  const miniCat=buildMiniCat(scene)
  miniCat.root.position.set(arena.x,arena.y+.1,arena.z+1.8)

  // 3 Storm Vine Knots tangling the Sun Windchime!
  const knotCoords=[[-15.2,9.0,-18.5],[-9.5,9.4,-23.0],[-3.8,9.0,-18.5]]
  for(let i=0;i<3;i++){
    const [kx,ky,kz]=knotCoords[i]
    const node=G(scene,kx,ky,kz)
    const mat=new T.MeshStandardMaterial({color:0x3c7d48,emissive:0x1b4f26,emissiveIntensity:.5})
    const knot=new T.Mesh(new T.TorusKnotGeometry(.58,.2,32,8),mat)
    node.add(knot)
    O(node,glowMat(0xffe478),0,0,0,.3).castShadow=false
    const beam=D(scene,glowMat(0x52c468,.7),0,0,0,.1,1)
    beam.castShadow=false
    const aPos=new T.Vector3(kx,ky,kz),bPos=new T.Vector3(arena.x,arena.y+4.2,arena.z)
    beam.position.lerpVectors(aPos,bPos,.5)
    beam.scale.y=aPos.distanceTo(bPos)
    beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),bPos.clone().sub(aPos).normalize())
    vineKnots.push({id:i,pos:aPos,baseY:ky,node,beam,untied:false})
  }

  // ===== 3 COLLECTIBLE CRYSTAL DEWDROPS (透明晨露) =====
  const dewCoords=[
    [-14.8,6.5,8.5,'巨大花盆上的透明露珠'],
    [-5.5,2.4,-2.5,'蜗牛邮筒旁的透明露珠'],
    [14.5,11.4,-7.2,'蒲公英风道上的透明露珠']
  ]
  for(let i=0;i<dewCoords.length;i++){
    const [dx,dy,dz,label]=dewCoords[i]
    const node=G(scene,dx,dy,dz)
    const mat=new T.MeshStandardMaterial({color:0xb8f6ff,emissive:0x4ac8eb,emissiveIntensity:.9,transparent:true,opacity:.85,roughness:.06})
    O(node,mat,0,0,0,.44,.58,.44).castShadow=false
    O(node,glowMat(0xffffff,.32),0,0,0,.82).castShadow=false
    dewdrops.push({id:i,x:dx,y:dy,z:dz,baseY:dy,label,node,collected:false})
  }

  // ===== GRAPPLE HOOKS =====
  function addHook(id,x,y,z,kind='swing',label='帽绳摆荡',radius=10.0){
    const node=G(scene,x,y,z)
    O(node,glowMat(0xffe885),0,0,0,.3).castShadow=false
    const ring=new T.Mesh(
      new T.TorusGeometry(.55,.08,8,24),
      glowMat(kind==='boss'?0xffe066:kind==='knot'?0x7ce88c:0x9cf4ff,.94)
    )
    node.add(ring)
    hooks.push({id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius})
  }
  addHook('cliff-hook',18.2,11.2,4.5,'swing','荡上蒲公英起飞悬崖！',11.5)
  addHook('rain-hook',12.5,8.0,-11.5,'swing','飞上暴雨莲叶花园！',11.5)
  addHook('gazebo-hook',-5.2,9.2,-15.5,'swing','荡上太阳风铃凉亭！',11.5)
  vineKnots.forEach((k,i)=>{
    addHook('knot-'+i,k.pos.x,k.pos.y,k.pos.z,'knot','用帽绳解开风暴藤蔓结！',9.8)
  })
  addHook('boss-chime',arena.x,arena.y+4.2,arena.z,'boss','敲响太阳风铃，呼唤雨后彩虹！',11.0)
  hooks.at(-1).active=false

  // ===== World Dynamic State =====
  let snailDelivered=false
  let stormCleared=false
  let mistTimer=0
  let gustPhase=0

  function setSnailDelivered(){
    snailDelivered=true
    lotusBridge.visible=true
    for(const {s,lp} of lotusSolids){
      s.min.set(lp.x-lp.r*.9,lp.y-.4,lp.z-lp.r*.9)
      s.max.set(lp.x+lp.r*.9,lp.y,lp.z+lp.r*.9)
    }
  }

  function triggerWaterCan(){mistTimer=4.5}

  function setStormCleared(){
    stormCleared=true
    rainbowGroup.visible=true
    vineKnots.forEach(k=>{k.untied=true;k.node.visible=false;k.beam.visible=false})
    hooks.filter(h=>h.kind==='knot'||h.kind==='boss').forEach(h=>h.active=false)
    raindrops.forEach(r=>{r.mesh.visible=false;r.ring.visible=false})
  }

  function updateWorld(time,dt,playerPos,chimePlaying){
    // Weather blending: Sunlit vs Rainstorm (Zones 34-35) vs Rainbow Victory!
    const inStormZone=!stormCleared&&playerPos&&(playerPos.z<-10.2&&playerPos.y>=5.2)
    const targetBg=stormCleared?rainbowBg:inStormZone?stormBg:sunBg
    scene.background.lerp(targetBg,1-Math.exp(-2.8*dt))
    scene.fog.color.copy(scene.background)
    sunLight.intensity=T.MathUtils.damp(sunLight.intensity,stormCleared?2.1:inStormZone?.75:1.9,3,dt)

    // Floating pollen
    const arr=pollenGeo.attributes.position.array
    for(let i=0;i<pollenCount;i++){
      const s=pollenSeed[i]
      arr[i*3]=s.x+sin(time*s.sp+s.ph)*1.1
      arr[i*3+1]=s.y+cos(time*s.sp*.7+s.ph)*.65
      arr[i*3+2]=s.z+sin(time*s.sp*.6+s.ph)*.9
    }
    pollenGeo.attributes.position.needsUpdate=true

    // Orange Cat & Mini Cat
    orangeCat.update(time,dt)
    miniCat.animate(time,stormCleared)

    // Watering Can Rainbow Mist
    if(mistTimer>0)mistTimer=max(0,mistTimer-dt)
    miniRainbow.visible=mistTimer>0

    // Porch Chime sway
    chimeTubes.forEach((t,i)=>{t.rotation.z=sin(time*(chimePlaying?7:2)+i)*(chimePlaying?.22:.04)})

    // Mushroom squash spring
    for(const m of mushrooms){
      const f=-m.squash*44-m.squashV*6.5
      m.squashV+=f*dt;m.squash+=m.squashV*dt
      const sy=clamp(1+m.squash,.56,1.25)
      m.node.scale.set(1-(sy-1)*.38,sy,1-(sy-1)*.38)
    }

    // Wind stream ribbons swirl
    for(const ws of windStreams){
      for(const r of ws.ribbons){
        r.t=(r.t+dt*.75)%1
        const px=ws.vx*(r.t-.5)*1.2+cos(r.a+time*4)*1.4
        const py=ws.vy*(r.t-.5)*1.2+sin(r.t*PI)*1.2
        const pz=ws.vz*(r.t-.5)*1.2+sin(r.a+time*4)*1.4
        r.mesh.position.set(px,py,pz)
        r.mesh.scale.setScalar(.18*sin(r.t*PI))
      }
    }

    // Giant Raindrops fall on Rainstorm Terrace!
    if(!stormCleared){
      for(const rd of raindrops){
        rd.y-=rd.speed*dt
        if(rd.y<6.4){
          rd.y=18.0+Math.random()*5.0
        }
        rd.mesh.position.y=rd.y
        const prog=clamp(1-(rd.y-6.4)/12,0,1)
        rd.ring.scale.setScalar(.35+prog*.95)
      }
    }

    // Swaying Bamboo Bridges in storm gale
    for(const sp of swayPlanks){
      const amp=stormCleared?.12:.65
      sp.y=sp.baseY+sin(time*2.2+sp.phase)*amp
      sp.node.position.y=sp.y
      sp.node.rotation.z=sin(time*2.4+sp.phase)*(stormCleared?.03:.16)
    }

    // Storm Wind Gust pulse on Gazebo
    gustPhase=(gustPhase+dt)%7.5
    const gustStrength=!stormCleared&&inStormZone&&gustPhase>4.8?sin((gustPhase-4.8)/2.7*PI)*7.5:0

    // Vine Knots & Boss Sun Chime
    let leftKnots=0
    for(const k of vineKnots){
      k.node.visible=!k.untied
      k.beam.visible=!k.untied
      const h=hooks.find(j=>j.id==='knot-'+k.id)
      if(!k.untied){
        leftKnots++
        k.pos.y=k.baseY+sin(time*2.6+k.id*2)*.22
        k.node.position.y=k.pos.y
        k.node.rotation.y=time*1.8
        if(h){h.active=true;h.pos.copy(k.pos);h.node.position.copy(k.pos)}
      }else if(h)h.active=false
    }
    const bh=hooks.find(h=>h.id==='boss-chime')
    if(bh)bh.active=!stormCleared&&leftKnots===0
    sunDisc.rotation.y=time*(stormCleared?2.2:.5)
    sunPillarTubes.forEach((tb,i)=>{tb.rotation.z=sin(time*(stormCleared?5:8)+i)*(stormCleared?.08:.24)})

    // Grapple hooks, Dewdrops, Photo bob
    for(const h of hooks){
      h.node.visible=h.active
      if(h.active){h.ring.rotation.y=time*2.2;h.ring.rotation.x=sin(time*1.7)*.5}
    }
    for(const dd of dewdrops){
      dd.node.visible=!dd.collected
      if(!dd.collected){dd.node.position.y=dd.baseY+sin(time*3+dd.id)*.22;dd.node.rotation.y=time*2.2}
    }
    if(photoFrame.visible)photoFrame.rotation.y=-PI/2+sin(time*1.5)*.15

    return {inStormZone,gustStrength,leftKnots}
  }

  return {
    solids,hooks,mushrooms,vines,windStreams,raindrops,leafShelters,swayPlanks,dewdrops,vineKnots,
    arena,snail,orangeCat,miniCat,photoFrame,
    setSnailDelivered,triggerWaterCan,setStormCleared,updateWorld,
    get snailDelivered(){return snailDelivered},
    get stormCleared(){return stormCleared}
  }
}
