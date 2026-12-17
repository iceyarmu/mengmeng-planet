import * as T from 'three'
import {group as G,box as B,ball as O,disc as D} from './art.js'
import {createVolumetricBeamMat} from './nightmare1-world.js'

const {sin,cos,abs,PI,max,min}=Math
const {clamp}=T.MathUtils

const glowMat=(color,opacity=1)=>new T.MeshBasicMaterial({
  color,transparent:opacity<1,opacity,depthWrite:opacity===1
})

function paintRect(w,h,draw){
  const cv=document.createElement('canvas')
  cv.width=w;cv.height=h
  draw(cv.getContext('2d'))
  const tex=new T.CanvasTexture(cv)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}

// ===== Handcrafted Surreal Car-Interior Diorama Textures =====
function makeTextures(){
  // 1. Dark Diamond-Quilted Car Seat Leather
  const leather=paintRect(256,256,c=>{
    c.fillStyle='#191d28';c.fillRect(0,0,256,256)
    c.strokeStyle='#0d1018';c.lineWidth=4
    for(let i=-256;i<512;i+=48){
      c.beginPath();c.moveTo(i,0);c.lineTo(i+256,256);c.stroke()
      c.beginPath();c.moveTo(i+256,0);c.lineTo(i,256);c.stroke()
    }
    c.fillStyle='rgba(120,160,200,0.04)'
    for(let y=24;y<256;y+=48)for(let x=24;x<256;x+=48){
      c.beginPath();c.arc(x,y,14,0,PI*2);c.fill()
    }
  })
  leather.wrapS=leather.wrapT=T.RepeatWrapping;leather.repeat.set(6,2)

  // 2. Industrial Brushed Steel & Dashboard Trim
  const metal=paintRect(256,256,c=>{
    c.fillStyle='#1e2430';c.fillRect(0,0,256,256)
    for(let y=0;y<256;y+=16){
      c.fillStyle=y%32===0?'#252c3b':'#1a202b'
      c.fillRect(0,y,256,12)
    }
    c.strokeStyle='#10141c';c.lineWidth=5;c.strokeRect(6,6,244,244)
    c.fillStyle='#0d1016'
    for(const x of [16,240])for(const y of [16,240]){c.beginPath();c.arc(x,y,5,0,PI*2);c.fill()}
  })
  metal.wrapS=metal.wrapT=T.RepeatWrapping;metal.repeat.set(8,2)

  // 3. Colossal Glowing Analog Car Speedometer & FM 98.6 Dashboard Clocktower Dial!
  const dial=paintRect(512,512,c=>{
    c.fillStyle='#070c14';c.fillRect(0,0,512,512)
    c.strokeStyle='#42c8c8';c.lineWidth=14
    c.beginPath();c.arc(256,256,230,0,PI*2);c.stroke()
    c.strokeStyle='#ffd674';c.lineWidth=4
    c.beginPath();c.arc(256,256,204,0,PI*2);c.stroke()
    // Radial ticks
    for(let i=0;i<=16;i++){
      const a=PI*.75+(i/16)*PI*1.5
      c.strokeStyle=i>=12?'#ff546b':'#8bf0e6'
      c.lineWidth=i%2===0?8:4
      c.beginPath()
      c.moveTo(256+cos(a)*164,256+sin(a)*164)
      c.lineTo(256+cos(a)*198,256+sin(a)*198)
      c.stroke()
    }
    c.fillStyle='#8cf5e6';c.font='bold 42px monospace';c.textAlign='center'
    c.fillText('FM 98.6',256,358)
    c.fillStyle='#ffd980';c.font='bold 24px monospace'
    c.fillText('SYDNEY ⇄ BEIJING',256,396)
  })

  // 4. Giant Cassette Tape Decal (Room 5 jump obstacle!)
  const cassette=paintRect(256,128,c=>{
    c.fillStyle='#242834';c.fillRect(0,0,256,128)
    c.fillStyle='#d9534f';c.fillRect(16,16,224,42)
    c.fillStyle='#fff6e0';c.font='bold 20px monospace';c.textAlign='center'
    c.fillText('SIDE A · NIGHT 03',128,44)
    c.fillStyle='#0c0e14'
    c.beginPath();c.arc(82,86,22,0,PI*2);c.arc(174,86,22,0,PI*2);c.fill()
    c.strokeStyle='#e8dcbe';c.lineWidth=4
    c.beginPath();c.arc(82,86,12,0,PI*2);c.arc(174,86,12,0,PI*2);c.stroke()
  })

  // 5. Soft Gaussian Glow & Contact AO
  const glow=paintRect(128,128,c=>{
    const g=c.createRadialGradient(64,64,2,64,64,62)
    g.addColorStop(0,'rgba(255,255,255,0.95)')
    g.addColorStop(.32,'rgba(255,240,200,0.45)')
    g.addColorStop(.7,'rgba(180,235,240,0.10)')
    g.addColorStop(1,'rgba(150,220,230,0)')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const ao=paintRect(128,128,c=>{
    const g=c.createRadialGradient(64,64,12,64,64,62)
    g.addColorStop(0,'rgba(2,4,8,0.82)')
    g.addColorStop(.6,'rgba(2,4,8,0.40)')
    g.addColorStop(1,'rgba(2,4,8,0)')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })

  return {leather,metal,dial,cassette,glow,ao}
}

function makeGlowSprite(tex,hex,size,opacity=.55){
  const sp=new T.Sprite(new T.SpriteMaterial({
    map:tex,color:hex,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending
  }))
  sp.scale.set(size,size,1)
  return sp
}

function addContactAO(parent,aoTex,x,y,z,sx,sz){
  const m=new T.Mesh(
    new T.PlaneGeometry(sx,sz),
    new T.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false})
  )
  m.rotation.x=-PI/2;m.position.set(x,y+.025,z)
  parent.add(m)
  return m
}

function addDomeLamp(parent,glowTex,x,y,z,colorHex=0x7ce8e0,intensity=38,castShadow=true,phase=0){
  const pivot=G(parent,x,y+3.0,z)
  D(pivot,0x141820,0,-1.45,0,.04,2.9)
  const shade=new T.Mesh(new T.ConeGeometry(.58,.38,14,1,true),new T.MeshStandardMaterial({color:0x1e2532,roughness:.65,side:T.DoubleSide}))
  shade.position.set(0,-2.9,0);pivot.add(shade)
  O(pivot,glowMat(colorHex,1),0,-3.08,0,.15).castShadow=false
  const halo=makeGlowSprite(glowTex,colorHex,2.1,.45);halo.position.set(0,-3.08,0);pivot.add(halo)

  const vGeo=new T.ConeGeometry(2.5,6.5,20,1,true)
  vGeo.translate(0,-3.25,0);vGeo.rotateX(-PI/2)
  const vCone=new T.Mesh(vGeo,createVolumetricBeamMat(colorHex,.18,6.5))
  vCone.position.set(0,-3.0,0);vCone.rotation.x=PI/2
  pivot.add(vCone)

  const sp=new T.SpotLight(colorHex,intensity,18,.62,.68,1.35)
  sp.position.set(0,-3.0,0)
  sp.castShadow=false
  const tgt=new T.Object3D();tgt.position.set(0,-9.5,0)
  pivot.add(sp,tgt);sp.target=tgt
  return {pivot,sp,vCone,x,y,z,colorHex,wantsShadow:castShadow,phase,baseInt:intensity}
}

// ===== Crawling Static-Shadow Wraith (Stunned by Bubu's F 98.6 Radio Pulse!) =====
function buildStaticWraith(parent,aoTex,x,y,z,roomId,opts={}){
  const root=G(parent,x,y,z)
  const darkMat=new T.MeshStandardMaterial({color:0x0b0e16,roughness:.92})
  const staticMat=new T.MeshBasicMaterial({color:0x66e6ff,wireframe:true,transparent:true,opacity:.45})
  const eyeMat=new T.MeshBasicMaterial({color:0xff4c65})

  const body=G(root,0,0,0)
  const coat=new T.Mesh(new T.ConeGeometry(.75,2.4,12),darkMat)
  coat.position.y=1.25;coat.castShadow=true;body.add(coat)
  // Crackling wireframe static aura
  const aura=new T.Mesh(new T.IcosahedronGeometry(.92,1),staticMat)
  aura.position.y=1.45;body.add(aura)
  const head=G(body,0,2.58,0)
  O(head,darkMat,0,0,0,.44,.52,.44)
  for(const sx of [-.15,.15])O(head,eyeMat,sx,.04,.4,.08,.045,.04).castShadow=false

  const leftArm=G(body,-.62,1.95,.1)
  B(leftArm,darkMat,0,-.55,0,.18,1.15,.18,.04)
  const rightArm=G(body,.62,1.95,.1)
  B(rightArm,darkMat,0,-.55,0,.18,1.15,.18,.04)
  addContactAO(root,aoTex,0,0,0,1.9,1.9)

  return {
    root,body,aura,head,leftArm,rightArm,eyeMat,
    roomId,
    homePos:new T.Vector3(x,y,z),
    speed:opts.speed??4.4,
    minX:opts.minX??(x-10),
    maxX:opts.maxX??(x+10),
    active:false,
    stunTimer:0,
    yaw:-PI/2
  }
}

// ===== Colossal 6.2m Shadow of Loneliness Titan (Room 5 Climax Pursuer -> Shatters into Fireflies!) =====
function buildLonelinessTitan(parent,glowTex,x,z){
  const root=G(parent,x,0,z)
  const darkMat=new T.MeshStandardMaterial({color:0x070a12,roughness:.95})
  const staticMat=new T.MeshBasicMaterial({color:0xff4c68,wireframe:true,transparent:true,opacity:.38})

  const torso=G(root,0,0,0)
  const cloak=new T.Mesh(new T.ConeGeometry(1.9,5.4,14),darkMat)
  cloak.position.y=2.8;cloak.castShadow=true;torso.add(cloak)
  const aura=new T.Mesh(new T.IcosahedronGeometry(2.1,1),staticMat)
  aura.position.y=3.4;torso.add(aura)

  const head=G(torso,0,5.65,0)
  O(head,darkMat,0,0,0,.78,.95,.78)
  D(head,darkMat,0,.48,0,1.75,.14) // Giant nightmare hat brim
  const eyeMat=new T.MeshBasicMaterial({color:0xff425c})
  for(const sx of [-.26,.26])O(head,eyeMat,sx,.05,.68,.12,.06,.06).castShadow=false

  const leftArm=G(torso,-1.45,4.4,.2)
  B(leftArm,darkMat,0,-1.2,0,.38,2.5,.38,.08)
  const rightArm=G(torso,1.45,4.4,.2)
  B(rightArm,darkMat,0,-1.2,0,.38,2.5,.38,.08)

  const glow=makeGlowSprite(glowTex,0xff3858,5.0,.42);glow.position.set(0,4.2,0);torso.add(glow)
  root.visible=false
  return {root,torso,aura,head,leftArm,rightArm,eyeMat,active:false,stunTimer:0,shattered:false}
}

export function buildCarAbyssWorld(){
  const scene=new T.Scene()
  scene.background=new T.Color(0x03060c)
  scene.fog=new T.FogExp2(0x040914,.022)
  const tex=makeTextures()

  const solids=[]
  const addSolid=(x,z,w,d,h,low=0,tag='')=>{
    const b=new T.Box3(new T.Vector3(x-w/2,low,z-d/2),new T.Vector3(x+w/2,h,z+d/2))
    b.tag=tag
    solids.push(b)
    return b
  }

  // ===== High-Contrast Little-Nightmares Lighting + Storm Lightning =====
  const hemi=new T.HemisphereLight(0x284768,0x05080f,.28)
  scene.add(hemi)
  const rimDir=new T.DirectionalLight(0x5292c4,.26)
  rimDir.position.set(16,22,-18)
  scene.add(rimDir)
  const lightningLight=new T.DirectionalLight(0xc2e8ff,0)
  lightningLight.position.set(-10,20,-12)
  scene.add(lightningLight)

  const leatherMat=new T.MeshStandardMaterial({map:tex.leather,roughness:.76})
  const metalMat=new T.MeshStandardMaterial({map:tex.metal,roughness:.58,metalness:.34})
  const crateGreenMat=new T.MeshStandardMaterial({color:0x2d6b38,roughness:.72})
  const clothMat=new T.MeshStandardMaterial({color:0x4a5260,roughness:.9})
  const copperMat=new T.MeshStandardMaterial({color:0xb86d3c,roughness:.42,metalness:.65})
  const brassMat=new T.MeshStandardMaterial({color:0xd8a842,roughness:.35,metalness:.68})
  const darkTrim=new T.MeshStandardMaterial({color:0x121620,roughness:.85})

  const domeLamps=[]
  // Single shared shadow-casting overhead spotlight (moves seamlessly to nearest room dome lamp -> 1 shadow map total, 0 shader recompiles!)
  const roomShadowLight=new T.SpotLight(0xffcf78,34,19,.64,.68,1.35)
  roomShadowLight.castShadow=true
  roomShadowLight.shadow.mapSize.set(512,512)
  roomShadowLight.shadow.bias=-.0018
  roomShadowLight.shadow.camera.near=.8
  roomShadowLight.shadow.camera.far=17
  const roomShadowTarget=new T.Object3D()
  scene.add(roomShadowLight,roomShadowTarget)
  roomShadowLight.target=roomShadowTarget

  // ===== Echo-Bridge Soundwave Platforms (Solidify for 7.0s when hit by Bubu's F 98.6 Radio Pulse!) =====
  const echoBridges=[]
  function addEchoBridge(x,y,z,w,d,roomId){
    const root=G(scene,x,y-.15,z)
    // Solid glowing sine-wave deck (visible & walkable when timer > 0!)
    const solidMat=new T.MeshStandardMaterial({
      color:0x78f0e4,emissive:0xffc864,emissiveIntensity:.85,roughness:.28,transparent:true,opacity:.14
    })
    const deck=B(root,solidMat,0,0,0,w,.28,d,.06)
    // Ghostly dashed frequency outline visible even when dormant so player sees where to pulse!
    const wire=new T.Mesh(
      new T.BoxGeometry(w+.06,.32,d+.06),
      new T.MeshBasicMaterial({color:0x76e8e0,wireframe:true,transparent:true,opacity:.28})
    )
    root.add(wire)
    const collider=addSolid(x,z,w,d,y,y-.32,'echoBridge')
    // Start dormant (collider disabled)!
    const origMin=collider.min.clone(),origMax=collider.max.clone()
    collider.min.set(999,999,999);collider.max.set(999,999,999)
    const entry={root,deck,solidMat,wire,collider,origMin,origMax,pos:new T.Vector3(x,y,z),roomId,timer:0}
    echoBridges.push(entry)
    return entry
  }

  // ===== Crackling Static Shadow Vine Walls (Shatter with Bubu's F 98.6 Radio Pulse!) =====
  const staticWalls=[]
  function addStaticWall(x,y,z,h,d,roomId){
    const root=G(scene,x,y+h/2,z)
    const mat=new T.MeshStandardMaterial({color:0x0e121c,emissive:0xff3050,emissiveIntensity:.55,roughness:.85})
    for(let i=-2;i<=2;i++){
      const bar=B(root,mat,(i%2)*.14,0,i*(d/5.2),.22,h,.26,.05)
      bar.rotation.z=(i%2===0?.08:-.08)
    }
    const wire=new T.Mesh(
      new T.BoxGeometry(.85,h,d),
      new T.MeshBasicMaterial({color:0xff4c68,wireframe:true,transparent:true,opacity:.45})
    )
    root.add(wire)
    const collider=addSolid(x,z,.95,d,y+h,y,'staticWall')
    const origMin=collider.min.clone(),origMax=collider.max.clone()
    const entry={root,wire,collider,origMin,origMax,pos:new T.Vector3(x,y+h/2,z),roomId,shattered:false}
    staticWalls.push(entry)
    return entry
  }

  // ===== BACKGROUND ABYSS: STORMY SYDNEY SKYLINE & COLOSSAL TWISTED CAR ROOF =====
  // Distant glowing Sydney Harbour Bridge arch outside giant car windows!
  const bridge=G(scene,48,-2,-26)
  const bMat=new T.MeshBasicMaterial({color:0x102033})
  for(const px of [-20,20])B(bridge,bMat,px,8,0,3.8,16,2.5,0)
  const arch=new T.Mesh(new T.TorusGeometry(20,.9,8,36,PI),bMat)
  arch.position.set(0,4,0);bridge.add(arch)
  B(bridge,bMat,0,5,0,46,.9,1.2,0)

  // Overhead Dark Car Headliner Roof (x = 0..144)
  B(scene,0x080c14,72,10.8,0,152,.6,11.0,0)

  // =========================================================================
  // ROOM 1 (x = 0 .. 28): TWISTED QUILTED BACKSEAT CANYON + FIRST 98.6 ECHO-BRIDGE!
  // =========================================================================
  B(scene,leatherMat,6.3,-.25,0,16.6,.5,9.0,0).receiveShadow=true // West Backseat Floor (x = -2..14.6)
  // Towering quilted leather backrest wall behind Room 1
  B(scene,leatherMat,7.0,4.8,-4.7,18.0,10.0,.9,.2).receiveShadow=true
  // Iconic Giant Green Storage Crate (step 1: y = 1.32) + Folded Grey Blanket Ridge (step 2: y = 2.35) + Seat Bolster (y = 2.55)
  B(scene,crateGreenMat,6.2,.66,0,2.4,1.32,3.4,.1).castShadow=true
  addContactAO(scene,tex.ao,6.2,0,0,3.2,4.2)
  addSolid(6.2,0,2.4,3.4,1.32,0,'greenCrate')

  B(scene,clothMat,9.5,1.15,0,2.8,2.3,4.2,.35).castShadow=true
  addContactAO(scene,tex.ao,9.5,0,0,3.6,5.0)
  addSolid(9.5,0,2.8,4.2,2.3,0,'blanket')

  B(scene,leatherMat,12.8,1.28,0,3.4,2.56,6.8,.25).castShadow=true
  addSolid(12.8,0,3.4,6.8,2.56,0,'seatRidge')

  // Wide Dark Footwell Chasm (x = 14.5 .. 22.3) -> Spanned by 3 Glowing FM 98.6 Soundwave Echo-Bridges!
  addEchoBridge(15.9,2.55,0,2.0,3.2,1)
  addEchoBridge(18.5,2.55,0,2.0,3.2,1)
  addEchoBridge(21.1,2.55,0,2.0,3.2,1)

  // Front Console Landing Platform (x = 22.4..28.4) stepping smoothly down into Room 2!
  B(scene,metalMat,24.4,1.28,0,4.0,2.56,8.2,.1).receiveShadow=true
  addSolid(24.4,0,4.0,8.2,2.56,0,'consoleStep1')
  B(scene,metalMat,27.0,.62,0,2.2,1.24,8.2,.08);addSolid(27.0,0,2.2,8.2,1.24,0,'consoleStep2')
  domeLamps.push(addDomeLamp(scene,tex.glow,4.5,5.0,0,0xffcf78,34,true,0))
  domeLamps.push(addDomeLamp(scene,tex.glow,18.5,5.6,0,0x76e8e0,32,false,1.8))

  // =========================================================================
  // ROOM 2 (x = 28 .. 56): UNDER-DASHBOARD CABLE TUNNEL (Static Vines + Stun Wraith!)
  // =========================================================================
  B(scene,metalMat,42.0,-.25,0,29.0,.5,9.2,0).receiveShadow=true
  B(scene,darkTrim,42.0,5.2,-4.7,29.0,10.8,.8,0)
  // Thick glowing copper & red/blue ignition cables draped along back wall
  for(const cy of [2.2,4.5,6.8]){
    B(scene,cy===4.5?0x8a2432:copperMat,42.0,cy,-4.2,28.0,.28,.28,.08)
  }

  // Static Vine Wall #0 blocking lower wiring lane (`x = 37.8`)
  addStaticWall(37.8,0,0,3.4,8.6,2)
  // Giant Copper Car Battery Step Crate (`x = 42.6, y = 1.15`) -> climb onto Upper Cable Catwalk!
  B(scene,copperMat,42.6,.58,0,2.2,1.16,2.8,.08).castShadow=true
  addContactAO(scene,tex.ao,42.6,0,0,2.9,3.5)
  addSolid(42.6,0,2.2,2.8,1.16,0,'battery')
  // Upper Ignition Cable Catwalk (`x = 44.5..56.0, y = 2.15`)
  B(scene,metalMat,50.2,2.02,0,11.6,.28,6.2,.06).receiveShadow=true
  addSolid(50.2,0,11.6,6.2,2.16,1.88,'cableWalk')
  // Static Vine Wall #1 blocking upper catwalk (`x = 48.2, y = 2.16`)
  addStaticWall(48.2,2.16,0,3.2,6.4,2)

  // Ignition Fuse Lever (`x = 52.2, y = 2.16, z = -1.6`) -> opens Dashboard Air Vent (`x = 55.6`)!
  const fuseLever=G(scene,52.2,2.16,-1.6)
  B(fuseLever,darkTrim,0,.45,0,.5,.9,.5,.05)
  const fuseHandle=B(fuseLever,brassMat,0,.95,0,.1,.7,.1,.02);fuseHandle.rotation.z=.45
  const fuseLed=O(fuseLever,glowMat(0xff4c65,1),0,.65,.28,.13);fuseLed.castShadow=false

  // Divider Wall Room 2 -> Room 3 (`x = 55.8`) with Upper Vent Doorway (`y = 2.16..4.6`)
  B(scene,darkTrim,55.8,1.08,0,1.2,2.16,9.4,0);addSolid(55.8,0,1.2,9.4,2.16,0,'wall')
  B(scene,darkTrim,55.8,7.6,0,1.2,5.6,9.4,0);addSolid(55.8,0,1.2,9.4,10.4,4.8,'wall')
  const ventDoor2=B(scene,metalMat,55.8,3.45,0,.45,2.65,6.6,.04)
  const ventDoor2Solid=addSolid(55.8,0,.7,6.6,4.8,2.16,'ventDoor2')
  domeLamps.push(addDomeLamp(scene,tex.glow,34.5,5.4,0,0xffc970,34,true,0.9))
  domeLamps.push(addDomeLamp(scene,tex.glow,49.0,6.2,0,0x78e8e0,34,false,2.7))

  // =========================================================================
  // ROOM 3 (x = 56 .. 86): COLOSSAL ANALOG DASHBOARD CLOCKTOWER (Pendulum + Dual FM Coils!)
  // =========================================================================
  B(scene,metalMat,71.0,-.25,0,31.0,.5,9.2,0).receiveShadow=true
  B(scene,darkTrim,71.0,5.2,-4.7,31.0,10.8,.8,0)
  // Step down from Room 2 Vent into Room 3 (`x = 57.6, y = 1.1`)
  B(scene,metalMat,57.6,.55,0,2.4,1.1,6.0,.06);addSolid(57.6,0,2.4,6.0,1.1,0,'stepDown')

  // SHOWSTOPPER: Giant 9.2m-wide Glowing Speedometer Dial on Back Wall (`x = 71, y = 4.9, z = -4.22`)!
  const dialMesh=new T.Mesh(new T.PlaneGeometry(9.2,9.2),new T.MeshBasicMaterial({map:tex.dial}))
  dialMesh.position.set(71.0,4.9,-4.22);scene.add(dialMesh)
  // Sweeping Giant Crimson Speedometer Needle!
  const speedNeedle=G(scene,71.0,4.9,-4.08)
  B(speedNeedle,0xff3e58,0,1.7,0,.22,3.6,.12,.04)
  D(speedNeedle,brassMat,0,0,0,.48,.22)
  const dialGlow=new T.PointLight(0x48d8d0,36,18,1.35);dialGlow.position.set(71.0,5.2,-1.5);scene.add(dialGlow)

  // Giant Swinging Rearview Mirror Pendulum (`x = 63.0`, swings cleanly west of Echo Bridge #1!)
  const mirrorPivot=G(scene,63.0,9.2,0)
  D(mirrorPivot,darkTrim,0,-3.8,0,.1,7.6)
  const mirrorHead=G(mirrorPivot,0,-7.6,0)
  B(mirrorHead,darkTrim,0,0,0,2.4,.95,.45,.12)
  const mirrorGlass=B(mirrorHead,glowMat(0xff4c65,.85),0,0,.25,2.1,.72,.05,0)
  const mirrorGlow=new T.PointLight(0xff3e58,28,9,1.4);mirrorGlow.position.set(0,-.4,.8);mirrorHead.add(mirrorGlow)

  // Echo-Bridge Frequency Steps climbing to Upper FM 98.6 Radio Tuning Deck (`y = 3.55`)!
  addEchoBridge(67.8,1.45,0,2.4,3.4,3)
  addEchoBridge(70.5,2.55,0,2.4,3.4,3)
  // Upper FM 98.6 Tuning Deck (`x = 72.4..85.8, y = 3.55`)
  B(scene,metalMat,79.1,3.4,0,13.6,.3,6.6,.06).receiveShadow=true
  addSolid(79.1,0,13.6,6.6,3.55,3.25,'tuningDeck')

  // Dual Golden Frequency Tuning Coils (`98` at x=75.2, `.6` at x=81.4 on Upper Deck!)
  function makeCoil(x,y,z){
    const root=G(scene,x,y,z)
    D(root,darkTrim,0,.35,0,.6,.7)
    const ring=new T.Mesh(new T.TorusGeometry(.48,.09,10,22),copperMat)
    ring.position.y=1.15;root.add(ring)
    const led=O(root,glowMat(0xff5268,1),0,1.15,0,.22);led.castShadow=false
    const sp=makeGlowSprite(tex.glow,0xff5268,2.0,.48);sp.position.set(0,1.15,0);root.add(sp)
    return {root,ring,led,sp,pos:new T.Vector3(x,y,z)}
  }
  const coilA=makeCoil(75.2,3.55,-1.8)
  const coilB=makeCoil(81.4,3.55,-1.8)

  // Divider Wall Room 3 -> Room 4 (`x = 85.8`) with Upper Defrost Gate (`y = 3.55..6.4`)
  B(scene,darkTrim,85.8,1.75,0,1.2,3.55,9.4,0);addSolid(85.8,0,1.2,9.4,3.55,0,'wall')
  B(scene,darkTrim,85.8,8.5,0,1.2,4.0,9.4,0);addSolid(85.8,0,1.2,9.4,10.5,6.5,'wall')
  const defrostGate=B(scene,metalMat,85.8,5.0,0,.45,2.9,6.6,.04)
  const defrostGateSolid=addSolid(85.8,0,.7,6.6,6.5,3.55,'defrostGate')

  // =========================================================================
  // ROOM 4 (x = 86 .. 114): STORM WINDSHIELD ABYSS — GIANT SWEEPING WIPER BLADES!
  // =========================================================================
  // Step down from Room 3 Defrost Gate onto Slick Dashboard Ledge (`y = 0`)
  B(scene,metalMat,87.6,1.75,0,2.8,3.55,6.6,.08);addSolid(87.6,0,2.8,6.6,3.55,0,'dashEntry')
  B(scene,metalMat,90.0,.85,0,2.2,1.7,6.6,.08);addSolid(90.0,0,2.2,6.6,1.7,0,'dashEntry2')
  // West Dash Ledge (`x = 90.8..98.2, y = 0`) & East Dash Ledge (`x = 102.2..114.2, y = 0`)
  B(scene,metalMat,94.5,-.25,0,7.6,.5,7.4,0).receiveShadow=true
  B(scene,metalMat,108.2,-.25,0,12.2,.5,7.4,0).receiveShadow=true
  // Middle Windshield Crack Abyss (`x = 98.2..102.2`) -> Solidified via Echo-Bridge #5 (`x = 100.2, y = 0`, full ledge depth!)
  addEchoBridge(100.2,0,0,3.9,6.6,4)

  // Giant Slanted Rain-Streaked Windshield Panes Behind Room 4 (`z = -4.2`)
  const glassPane=new T.Mesh(
    new T.PlaneGeometry(30,10.5),
    new T.MeshStandardMaterial({color:0x14283e,roughness:.12,metalness:.5,transparent:true,opacity:.42})
  )
  glassPane.position.set(100,4.8,-4.2);glassPane.rotation.x=-.22;scene.add(glassPane)

  // TWO COLOSSAL SWEEPING WINDSHIELD WIPER BLADES (`x = 94.5` & `x = 105.5`)!
  // Crouch (`C`) inside the glowing teal Recessed Air-Vent Pocket right underneath the sweeping blade (y = 1.35) OR sprint past between sweeps!
  function makeGiantWiper(x,phase){
    const pivot=G(scene,x,0,-4.0)
    const arm=G(pivot,0,0,0)
    // Blade spans local z ∈ [0.2, 7.0] (length 6.8m) matching hitbox along ∈ [0.3, 6.9] pixel-perfectly!
    B(arm,0x0c0f16,0,1.55,3.6,.42,.38,6.8,.06)
    // Bright crimson rubber warning strip along wiper edge so player reads timing unmistakably!
    B(arm,glowMat(0xff425c,.92),0,1.35,3.6,.14,.12,6.7,0)
    // Recessed Vent Crouch Sanctuary Strip directly on the dashboard floor!
    const ventStrip=B(scene,glowMat(0x52e2d8,.35),x,.03,0,2.2,.04,5.6,0)
    ventStrip.castShadow=false
    return {pivot,arm,x,phase,angle:0,lastSweepSign:1}
  }
  const wipers=[makeGiantWiper(94.5,0),makeGiantWiper(105.5,PI*.85)]
  domeLamps.push(addDomeLamp(scene,tex.glow,94.5,5.8,0,0x70c4e8,30,false,1.4))
  domeLamps.push(addDomeLamp(scene,tex.glow,106.5,5.8,0,0x70c4e8,30,false,3.0))

  // =========================================================================
  // ROOM 5 (x = 114 .. 144): DAWN OF FM 98.6 — SHADOW OF LONELINESS CLIMAX CHASE!
  // =========================================================================
  B(scene,metalMat,129.0,-.25,0,31.0,.5,8.6,0).receiveShadow=true
  B(scene,darkTrim,129.0,5.2,-4.7,31.0,10.8,.8,0)

  // Obstacle 1 (`x = 122.2`): Giant Tumbled Cassette Tape (`h = 1.05` -> JUMP OVER while sprinting!)
  const casMesh=new T.Mesh(
    new T.BoxGeometry(1.4,1.05,6.8),
    new T.MeshStandardMaterial({map:tex.cassette,roughness:.55})
  )
  casMesh.position.set(122.2,.52,0);casMesh.castShadow=true;scene.add(casMesh)
  addSolid(122.2,0,1.4,7.4,1.05,0,'cassette')

  // Obstacle 2 (`x = 126.8`): Crackling Static Wall #2 -> SHATTER ON THE RUN WITH F 98.6 PULSE!
  addStaticWall(126.8,0,0,3.8,8.4,5)

  // Obstacle 3 (`x = 131.6`): Crashed Giant Steering Column (`low = 1.38` -> DIVE-SLIDE C UNDERNEATH!)
  B(scene,darkTrim,131.6,4.2,0,1.4,5.6,8.8,.12)
  const wheelRim=new T.Mesh(new T.TorusGeometry(2.3,.32,10,24),darkTrim)
  wheelRim.position.set(131.6,3.6,0);wheelRim.rotation.y=PI/2;scene.add(wheelRim)
  addSolid(131.6,0,1.4,8.8,7.0,1.38,'steerSlide')

  // FINALE GOAL (`x = 138.2`): GIANT GLOWING FM 98.6 BROADCAST CORE & GOLDEN BEIJING LIGHT PORTAL!
  const radioCore=G(scene,138.2,0,0)
  D(radioCore,brassMat,0,.4,0,2.2,.8)
  const coreOrb=O(radioCore,glowMat(0xffe082,1),0,2.4,0,.95);coreOrb.castShadow=false
  const coreRing1=new T.Mesh(new T.TorusGeometry(1.75,.11,10,32),glowMat(0x78f0e4,.92))
  coreRing1.position.y=2.4;radioCore.add(coreRing1)
  const coreRing2=new T.Mesh(new T.TorusGeometry(2.35,.08,10,32),glowMat(0xffd778,.78))
  coreRing2.position.y=2.4;radioCore.add(coreRing2)
  const coreGlow=makeGlowSprite(tex.glow,0xffe082,6.2,.75);coreGlow.position.set(0,2.4,0);radioCore.add(coreGlow)
  const coreLight=new T.PointLight(0xffcf74,56,22,1.2);coreLight.position.set(-1.5,2.6,0);radioCore.add(coreLight)
  // Supernova Sky Pillar that erupts upward from the 98.6 Core when Dawn breaks!
  const corePillarMat=new T.MeshBasicMaterial({
    color:0xffe48a,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending
  })
  const corePillar=new T.Mesh(new T.CylinderGeometry(.55,1.85,18,24,1,true),corePillarMat)
  corePillar.position.y=9.0;radioCore.add(corePillar)

  // 6 Diagonal Volumetric Golden Sunrise God-Ray Shafts piercing through Room 5 on Dawn Climax!
  const dawnRays=[121,125,129,133,137,140.5].map((rx,idx)=>{
    const rGeo=new T.ConeGeometry(3.2,14.5,18,1,true)
    rGeo.translate(0,-7.25,0);rGeo.rotateX(-PI/2)
    const mat=createVolumetricBeamMat(idx%2===0?0xffe08a:0xffb874,0.0,14.5)
    const mesh=new T.Mesh(rGeo,mat)
    mesh.position.set(rx,10.5,-1.2+(idx%2)*.9)
    mesh.rotation.set(PI/2+.16,0,-.24)
    mesh.visible=false
    scene.add(mesh)
    return {mesh,mat,baseOp:idx%2===0?.28:.22,phase:idx*.9}
  })

  // 3 Staggered Giant 3D Shockwave Rings + Expanding Radiance Nova Sphere!
  const dawnWaves=[0xffe896,0x78f5ec,0xffb48a].map((hex,i)=>{
    const ring=new T.Mesh(
      new T.RingGeometry(.72,1.0,48),
      new T.MeshBasicMaterial({color:hex,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
    )
    ring.position.set(138.2,2.2,0)
    ring.rotation.x=-PI/2+(i-1)*.22
    ring.visible=false
    scene.add(ring)
    return {ring,delay:i*.26}
  })
  const dawnNovaMat=new T.MeshBasicMaterial({
    color:0xfff0b8,transparent:true,opacity:0,wireframe:true,depthWrite:false,blending:T.AdditiveBlending
  })
  const dawnNova=new T.Mesh(new T.IcosahedronGeometry(1,2),dawnNovaMat)
  dawnNova.position.set(138.2,2.4,0);dawnNova.visible=false;scene.add(dawnNova)

  // Rising Golden Dawn Sunburst behind Room 5!
  const dawnSun=makeGlowSprite(tex.glow,0xffcf78,24,0)
  dawnSun.position.set(138.5,2.2,-11.5)
  scene.add(dawnSun)

  // 56-Piece 3D Titan Shatter Shard Pool (Obsidian & Molten-Gold Exploding Shards!)
  const titanShards=[]
  const shardGeo=new T.OctahedronGeometry(.36,0)
  const shardMats=[
    new T.MeshStandardMaterial({color:0x0c101a,emissive:0xffd46e,emissiveIntensity:1.6,roughness:.25,metalness:.5}),
    new T.MeshStandardMaterial({color:0x1b1428,emissive:0x78f5ec,emissiveIntensity:1.4,roughness:.2,metalness:.6}),
    new T.MeshBasicMaterial({color:0xffe694}),
    new T.MeshBasicMaterial({color:0xff748c})
  ]
  function clearShards(){
    for(const s of titanShards)scene.remove(s.mesh)
    titanShards.length=0
  }
  function shatterTitan(origin){
    clearShards()
    for(let i=0;i<56;i++){
      const m=new T.Mesh(shardGeo,shardMats[i%4])
      const sx=.55+Math.random()*1.35,sy=.7+Math.random()*1.65,sz=.45+Math.random()*1.1
      m.scale.set(sx,sy,sz)
      m.position.set(
        origin.x+(Math.random()-.5)*2.8,
        .5+Math.random()*5.4,
        origin.z+(Math.random()-.5)*2.4
      )
      const ang=Math.random()*PI*2
      const radial=5.5+Math.random()*11.5
      // Blast strongly away from 98.6 Core (-X bias) and upward in a dramatic radial explosion!
      const vel=new T.Vector3(
        Math.cos(ang)*radial-4.2,
        3.5+Math.random()*10.5,
        Math.sin(ang)*radial
      )
      const spin=new T.Vector3((Math.random()-.5)*14,(Math.random()-.5)*14,(Math.random()-.5)*14)
      scene.add(m)
      titanShards.push({mesh:m,vel,spin,life:1.7+Math.random()*1.5,maxLife:3.0,baseScale:m.scale.clone()})
    }
  }

  // Finale Red Chase Corridor Lights (turn warm sunrise gold when Dawn breaks!)
  const chaseLights=[118,125,132].map(lx=>{
    const lt=new T.PointLight(0xff2c48,0,16,1.3)
    lt.position.set(lx,5.2,0);scene.add(lt)
    return lt
  })

  // Foreground Parallax Silhouette Frame (top rafters & doorway frames ONLY — zero lane obstruction!)
  const fgMat=new T.MeshBasicMaterial({color:0x04070d})
  for(const fx of [14,28,42,56,71,86,100,114,128,140]){
    B(scene,fgMat,fx,7.6,6.2,1.3,4.0,.35,0)
  }
  for(const fx of [28.0,55.8,85.8,113.8]){
    B(scene,fgMat,fx,2.3,6.2,.62,5.0,.35,0)
  }

  // ===== ENEMIES: 2 Static Wraiths (Room 2 & Room 3) + Colossal Shadow of Loneliness Titan (Room 5)! =====
  const wraiths=[
    buildStaticWraith(scene,tex.ao,41.5,0,-1.5,2,{speed:4.2,minX:29.5,maxX:44.0}),
    buildStaticWraith(scene,tex.ao,78.5,3.55,1.2,3,{speed:4.0,minX:73.0,maxX:84.5})
  ]
  const titan=buildLonelinessTitan(scene,tex.glow,111.5,0)

  // Rain Streaks + Golden Dawn Fireflies (emerge when Nightmare shatters!)
  const rainCount=160
  const rainGeo=new T.BufferGeometry()
  const rainArr=new Float32Array(rainCount*6)
  const rainPos=[]
  for(let i=0;i<rainCount;i++){
    rainPos.push({x:Math.random()*144,y:Math.random()*11,z:-3.5-Math.random()*6})
  }
  rainGeo.setAttribute('position',new T.BufferAttribute(rainArr,3))
  const rainMat=new T.LineBasicMaterial({color:0x7eb8d8,transparent:true,opacity:.34})
  scene.add(new T.LineSegments(rainGeo,rainMat))

  const flyCount=320
  const flyGeo=new T.BufferGeometry()
  const flyArr=new Float32Array(flyCount*3)
  for(let i=0;i<flyCount;i++){
    flyArr[i*3]=114+Math.random()*30
    flyArr[i*3+1]=.2+Math.random()*8.2
    flyArr[i*3+2]=(Math.random()-.5)*9.5
  }
  flyGeo.setAttribute('position',new T.BufferAttribute(flyArr,3))
  const flyMat=new T.PointsMaterial({color:0xffe694,size:.28,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false})
  scene.add(new T.Points(flyGeo,flyMat))

  // Expanding 3D Golden FM 98.6 Radio Pulse Ring Visual!
  const pulseRing=new T.Mesh(
    new T.RingGeometry(.55,.85,36),
    new T.MeshBasicMaterial({color:0xffe084,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
  )
  pulseRing.rotation.x=-PI/2
  scene.add(pulseRing)
  const pulseDome=new T.Mesh(
    new T.SphereGeometry(1,22,16),
    new T.MeshBasicMaterial({color:0x7af0e4,transparent:true,opacity:0,wireframe:true,depthWrite:false,blending:T.AdditiveBlending})
  )
  scene.add(pulseDome)

  let vent2Open=0,defrostOpen=0,lightningCd=8.0,lightningFlash=0,dawnBlend=0,dawnClock=0

  return {
    scene,solids,tex,
    echoBridges,staticWalls,wraiths,titan,wipers,
    fuseLever,fuseHandle,fuseLed,ventDoor2,ventDoor2Solid,
    mirrorPivot,mirrorHead,
    coilA,coilB,defrostGate,defrostGateSolid,
    radioCore,coreOrb,coreLight,chaseLights,
    pulseRing,pulseDome,
    shatterTitan,clearShards,
    resetDawnFx(){
      dawnBlend=0;dawnClock=0
      clearShards()
      corePillarMat.opacity=0
      dawnSun.material.opacity=0;dawnSun.position.y=2.2
      for(const r of dawnRays){r.mesh.visible=false;r.mat.uniforms.uOpacity.value=0}
      for(const w of dawnWaves){w.ring.visible=false;w.ring.material.opacity=0}
      dawnNova.visible=false;dawnNovaMat.opacity=0
      scene.background.setHex(0x03060c);scene.fog.color.setHex(0x040914);scene.fog.density=.022
      hemi.color.setHex(0x284768);hemi.intensity=.28
      rainMat.opacity=.34;flyMat.opacity=0
    },
    getMirrorWorldPos(){
      const v=new T.Vector3()
      mirrorHead.getWorldPosition(v)
      return v
    },
    resetRoomMechanics(roomIdx,st){
      // Reset Echo Bridges in this room
      for(const eb of echoBridges){
        if(eb.roomId===roomIdx){
          eb.timer=0
          eb.collider.min.set(999,999,999);eb.collider.max.set(999,999,999)
        }
      }
      // Reset Static Walls in this room
      for(const sw of staticWalls){
        if(sw.roomId===roomIdx){
          sw.shattered=false;sw.root.visible=true
          sw.collider.min.copy(sw.origMin);sw.collider.max.copy(sw.origMax)
        }
      }
      // Reset Wraiths in this room
      for(const w of wraiths){
        if(w.roomId===roomIdx){
          w.root.position.copy(w.homePos);w.active=false;w.stunTimer=0
        }
      }
      if(roomIdx===2){
        st.vent2Unlocked=false;vent2Open=0
        ventDoor2.position.y=3.45
        ventDoor2Solid.min.set(55.45,2.16,-3.3);ventDoor2Solid.max.set(56.15,4.8,3.3)
        fuseHandle.rotation.z=.45;fuseLed.material.color.setHex(0xff4c65)
      }else if(roomIdx===3){
        st.coilA=false;st.coilB=false;defrostOpen=0
        coilA.led.material.color.setHex(0xff5268);coilA.sp.material.color.setHex(0xff5268)
        coilB.led.material.color.setHex(0xff5268);coilB.sp.material.color.setHex(0xff5268)
        defrostGate.position.y=5.0
        defrostGateSolid.min.set(85.45,3.55,-3.3);defrostGateSolid.max.set(86.15,6.5,3.3)
      }else if(roomIdx===5){
        st.chaseStarted=false
        titan.active=false;titan.stunTimer=0;titan.shattered=false
        titan.root.visible=false;titan.root.position.set(111.5,0,0)
      }
    },
    update(t,dt,st,onThunder,onWiper,playerX=0){
      // Modulate intensity instead of toggling .visible + 1 shared shadow lamp for silky 60fps & 0 shader recompiles!
      let bestShadowLamp=null,bestDist=Infinity
      for(const l of domeLamps){
        const d=abs(l.x-playerX)
        const near=d<26
        l.vCone.visible=near
        if(!near){l.sp.intensity=0;continue}
        l.pivot.rotation.z=sin(t*1.1+l.phase)*.07
        const fl=sin(t*16+l.phase)*sin(t*5.7+l.phase)>.84?.45:1
        l.sp.intensity=l.baseInt*fl
        if(l.wantsShadow&&d<bestDist){bestDist=d;bestShadowLamp=l}
      }
      if(bestShadowLamp){
        const sway=sin(t*1.1+bestShadowLamp.phase)*.07
        roomShadowLight.color.setHex(bestShadowLamp.colorHex)
        roomShadowLight.intensity=bestShadowLamp.sp.intensity*.85
        bestShadowLamp.sp.intensity*=.25
        roomShadowLight.position.set(bestShadowLamp.x,bestShadowLamp.y,bestShadowLamp.z)
        roomShadowTarget.position.set(bestShadowLamp.x+sin(sway)*6.5,bestShadowLamp.y-6.5,bestShadowLamp.z)
      }else{
        roomShadowLight.intensity=0
      }
      dialGlow.intensity=abs(71-playerX)<32?(st.coilA&&st.coilB?58:36):0
      mirrorGlow.intensity=abs(63-playerX)<28?28:0
      coreLight.intensity=(playerX>106||st.dawnBroken)?(st.dawnBroken?56+110*dawnBlend:56):0

      // Storm Lightning (stops once Dawn breaks!)
      if(!st.dawnBroken){
        lightningCd-=dt
        if(lightningCd<=0){lightningCd=8+Math.random()*7;lightningFlash=1;onThunder?.()}
        if(lightningFlash>0){
          lightningFlash=max(0,lightningFlash-dt*3.2)
          lightningLight.intensity=lightningFlash*3.8
        }else lightningLight.intensity=0
      }else{
        lightningLight.intensity=0
      }

      // Echo-Bridge Soundwave Timer & Glow!
      for(const eb of echoBridges){
        if(eb.timer>0){
          eb.timer=max(0,eb.timer-dt)
          eb.collider.min.copy(eb.origMin);eb.collider.max.copy(eb.origMax)
          const warnBlink=eb.timer<1.5?(sin(t*22)>0?.85:.32):.92
          eb.solidMat.opacity=warnBlink
          eb.wire.material.opacity=.85
          eb.root.position.y=eb.pos.y-.15+sin(t*5+eb.pos.x)*.03
        }else{
          eb.collider.min.set(999,999,999);eb.collider.max.set(999,999,999)
          eb.solidMat.opacity=.14
          eb.wire.material.opacity=.44
        }
      }

      // Static Wall shimmer
      for(const sw of staticWalls){
        sw.root.visible=!sw.shattered
        if(!sw.shattered)sw.wire.scale.setScalar(1+sin(t*14)*.04)
      }

      // Room 2 Vent Door
      if(st.vent2Unlocked&&vent2Open<1){
        vent2Open=min(1,vent2Open+dt*1.1)
        ventDoor2.position.y=3.45+vent2Open*2.9
        fuseHandle.rotation.z=-.45;fuseLed.material.color.setHex(0x52f2a8)
        if(vent2Open>.6){ventDoor2Solid.min.set(999,999,999);ventDoor2Solid.max.set(999,999,999)}
      }

      // Room 3 Speedometer Needle + Swinging Rearview Mirror Pendulum + Coils + Defrost Gate
      speedNeedle.rotation.z=-.4+sin(t*.85)*1.15
      mirrorPivot.rotation.z=sin(t*1.45)*.50
      coilA.ring.rotation.y=t*(st.coilA?5.5:1.2)
      coilB.ring.rotation.y=-t*(st.coilB?5.5:1.2)
      if(st.coilA){coilA.led.material.color.setHex(0x52f2a8);coilA.sp.material.color.setHex(0x52f2a8)}
      if(st.coilB){coilB.led.material.color.setHex(0x52f2a8);coilB.sp.material.color.setHex(0x52f2a8)}
      if(st.coilA&&st.coilB&&defrostOpen<1){
        defrostOpen=min(1,defrostOpen+dt*1.05)
        defrostGate.position.y=5.0+defrostOpen*3.1
        dialGlow.color.setHex(0xffd778);dialGlow.intensity=58
        if(defrostOpen>.6){defrostGateSolid.min.set(999,999,999);defrostGateSolid.max.set(999,999,999)}
      }

      // Room 4 Colossal Sweeping Windshield Wipers!
      for(const w of wipers){
        const raw=sin(t*1.55+w.phase)
        w.angle=raw*.72 // Sweeps left-right across ±41°!
        w.arm.rotation.y=w.angle
        const sgn=raw>=0?1:-1
        if(sgn!==w.lastSweepSign){w.lastSweepSign=sgn;onWiper?.(w.x)}
      }

      // Room 5 FM 98.6 Broadcast Core spin + EPIC Dawn Transformation!
      const coreSpd=st.dawnBroken?2.8:1
      coreRing1.rotation.y=t*2.4*coreSpd;coreRing1.rotation.x=sin(t*1.6*coreSpd)*.6
      coreRing2.rotation.y=-t*1.9*coreSpd;coreRing2.rotation.z=cos(t*1.4*coreSpd)*.5
      coreOrb.scale.setScalar((st.dawnBroken?1.25:1)+sin(t*6)*.1)

      // Animate exploding 3D Titan obsidian-gold shards!
      for(let i=titanShards.length-1;i>=0;i--){
        const s=titanShards[i]
        s.life-=dt
        s.vel.y-=14*dt
        s.mesh.position.addScaledVector(s.vel,dt)
        if(s.mesh.position.y<.2){s.mesh.position.y=.2;s.vel.y=abs(s.vel.y)*.42;s.vel.x*=.78;s.vel.z*=.78}
        s.mesh.rotation.x+=s.spin.x*dt;s.mesh.rotation.y+=s.spin.y*dt;s.mesh.rotation.z+=s.spin.z*dt
        const k=clamp(s.life/1.1,0,1)
        s.mesh.scale.copy(s.baseScale).multiplyScalar(max(.01,k))
        if(s.life<=0){scene.remove(s.mesh);titanShards.splice(i,1)}
      }

      if(st.dawnBroken){
        dawnClock+=dt
        dawnBlend=min(1,dawnBlend+dt*.52)
        // Rich Dawn Sunrise palette: deep midnight -> twilight violet -> warm rose-gold horizon!
        const dawnSky=new T.Color(0x281f3b).lerp(new T.Color(0x523152),clamp((dawnBlend-.35)/.65,0,1))
        scene.background.setHex(0x03060c).lerp(dawnSky,dawnBlend)
        scene.fog.color.copy(scene.background)
        scene.fog.density=.022-.014*dawnBlend
        hemi.color.setHex(0x284768).lerp(new T.Color(0xffe0a6),dawnBlend)
        hemi.intensity=.28+1.55*dawnBlend
        coreLight.intensity=56+110*dawnBlend
        coreGlow.scale.setScalar(6.2+dawnBlend*6.5+sin(t*7)*.8)
        corePillarMat.opacity=min(.46,dawnClock*.85)*(.85+sin(t*9)*.15)
        corePillar.scale.set(1+sin(t*6)*.12,1,1+sin(t*6)*.12)
        // 3 Staggered Giant 3D Shockwave Rings sweeping the entire car abyss!
        for(const w of dawnWaves){
          const wt=dawnClock-w.delay
          if(wt>0&&wt<1.85){
            const p=wt/1.85
            w.ring.visible=true
            w.ring.scale.setScalar(.8+p*38)
            w.ring.material.opacity=(1-p)*(1-p)*.92
          }else{
            w.ring.visible=false
          }
        }
        // Expanding Golden Radiance Nova Sphere
        if(dawnClock<1.6){
          const p=dawnClock/1.6
          dawnNova.visible=true
          dawnNova.scale.setScalar(1.0+p*28)
          dawnNova.rotation.y=dawnClock*2.2;dawnNova.rotation.x=dawnClock*1.5
          dawnNovaMat.opacity=(1-p)*.65
        }else{
          dawnNova.visible=false
        }
        // 6 Volumetric Golden Sunrise God-Ray Shafts piercing through Room 5!
        for(const r of dawnRays){
          r.mesh.visible=true
          r.mat.uniforms.uOpacity.value=r.baseOp*dawnBlend*(.85+sin(t*2.4+r.phase)*.15)
        }
        // Rising Golden Dawn Sunburst behind Room 5!
        dawnSun.position.y=2.2+dawnBlend*4.6
        dawnSun.material.opacity=dawnBlend*.88
        dawnSun.scale.setScalar(18+dawnBlend*12+sin(t*3)*.9)

        rainMat.opacity=max(0,.34*(1-dawnBlend*1.4))
        flyMat.opacity=min(1,dawnBlend*1.15)
        for(const lt of chaseLights){lt.color.setHex(0xffd482);lt.intensity=38*dawnBlend}
        // 320 Swirling Golden Fireflies soaring upward & spiraling around the 98.6 Core!
        const fa=flyGeo.attributes.position
        for(let i=0;i<flyCount;i++){
          flyArr[i*3+1]+=dt*(1.1+(i%4)*.42)
          flyArr[i*3]+=sin(t*2.6+i)*.95*dt
          flyArr[i*3+2]+=cos(t*2.2+i*1.3)*.75*dt
          if(flyArr[i*3+1]>9.2){flyArr[i*3+1]=.2;flyArr[i*3]=116+Math.random()*26}
        }
        fa.needsUpdate=true
      }else{
        for(let i=0;i<chaseLights.length;i++){
          chaseLights[i].color.setHex(0xff2c48)
          chaseLights[i].intensity=st.chaseStarted?(sin(t*13+i*2)>0?48:8):0
        }
      }

      // Falling rain streaks
      const ra=rainGeo.attributes.position
      for(let i=0;i<rainCount;i++){
        const rp=rainPos[i]
        rp.y-=19*dt
        if(rp.y<0){rp.y=11.0;rp.x=Math.random()*144}
        const k=i*6
        rainArr[k]=rp.x;rainArr[k+1]=rp.y;rainArr[k+2]=rp.z
        rainArr[k+3]=rp.x+.22;rainArr[k+4]=rp.y+.8;rainArr[k+5]=rp.z
      }
      ra.needsUpdate=true
    }
  }
}
