import * as T from 'three'
import {group as G,box as B,ball as O,disc as D} from './art.js'
import bubuSydneyUrl from './bubu-sydney.jpg'
import {makePostcardTexture} from './story-core.js'

const {sin,cos,abs,PI,max,min}=Math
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

function makeButtonToken(parent,x,y,z){
  const root=G(parent,x,y,z)
  const ring=D(root,new T.MeshStandardMaterial({color:0xd62442,emissive:0x660b1c,emissiveIntensity:.65,roughness:.35}),0,0,0,.44,.14)
  ring.rotation.x=PI/2
  root.add(new T.Mesh(new T.TorusGeometry(.42,.055,8,24),glowMat(0xffe194,.95)))
  for(const [dx,dy] of [[-.11,.11],[.11,.11],[-.11,-.11],[.11,-.11]]){
    O(root,0xffeac2,dx,dy,.06,.042).castShadow=false
  }
  return root
}

function makePolaroid3D(parent,x,y,z,imgOrTex,rotY=0){
  const root=G(parent,x,y,z)
  root.rotation.y=rotY
  B(root,0xfffaf0,0,0,0,1.45,1.65,.09,.03)
  const tex=typeof imgOrTex==='string'?new T.TextureLoader().load(imgOrTex):imgOrTex
  tex.colorSpace=T.SRGBColorSpace
  const photo=new T.Mesh(new T.PlaneGeometry(1.2,1.12),new T.MeshBasicMaterial({map:tex}))
  photo.position.set(0,.12,.055)
  root.add(photo)
  O(root,glowMat(0xffdf8e,.25),0,0,0,1.02).castShadow=false
  return root
}

// Sculpted Golden Clockwork Gear Platform (spins cleanly and FREEZES when Time-Freeze is active!)
function makeGearPlatform(parent,x,y,z,r=2.8,col=0xd9a148){
  const root=G(parent,x,y,z)
  const mat=new T.MeshStandardMaterial({color:col,roughness:.38,metalness:.48})
  D(root,mat,0,0,0,r,.45)
  for(let i=0;i<10;i++){
    const a=(i/10)*PI*2
    B(root,mat,cos(a)*(r+.22),0,sin(a)*(r+.22),.58,.42,.58,.06).rotation.y=-a
  }
  D(root,0xfff2c6,0,.24,0,r*.38,.08)
  return root
}

// Glowing Heart Pedestal for the 4-Hero Ensemble Stage!
function makeHeartPedestal(parent,x,y,z,color,label){
  const root=G(parent,x,y,z)
  D(root,0x493b5c,0,.15,0,1.65,.3)
  const topMat=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.25,roughness:.35})
  const pad=D(root,topMat,0,.36,0,1.35,.18)
  const ring=new T.Mesh(new T.TorusGeometry(1.42,.08,8,28),glowMat(color,.75))
  ring.rotation.x=PI/2;ring.position.y=.48;root.add(ring)
  const beam=new T.Mesh(
    new T.CylinderGeometry(1.2,1.2,4.5,20,1,true),
    new T.MeshBasicMaterial({color,transparent:true,opacity:.0,side:T.DoubleSide,depthWrite:false})
  )
  beam.position.y=2.6;root.add(beam)
  return {root,pad,topMat,ring,beam,pos:new T.Vector3(x,y,z),color,label,lit:false}
}

export function buildReunionWorld(){
  const scene=new T.Scene()
  const skyPreDawn=new T.Color(0x1f1c3b)
  const skyFreeze=new T.Color(0x2e2618)
  const skySunrise=new T.Color(0xffbe88)
  scene.background=skyPreDawn.clone()
  scene.fog=new T.FogExp2(0x1f1c3b,.008)

  const solids=[]
  const hooks=[]
  const buttons=[]
  const updrafts=[]
  const addSolid=(x,z,w,d,h,low=0,tag='')=>{
    const b=new T.Box3(new T.Vector3(x-w/2,low,z-d/2),new T.Vector3(x+w/2,h,z+d/2))
    b.tag=tag
    solids.push(b)
    return b
  }

  // ===== 5:00 AM -> 6:00 AM Warm Beijing Living Hall Lighting =====
  const hemi=new T.HemisphereLight(0xd2d8ff,0x9e7460,1.38)
  scene.add(hemi)
  const sun=new T.DirectionalLight(0xffdfb0,1.45)
  sun.position.set(14,26,18)
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,far:95})
  sun.shadow.normalBias=.03
  scene.add(sun)

  const sunriseLight=new T.PointLight(0xffcb78,40,42,1.2)
  sunriseLight.position.set(0,11.5,-22.5);scene.add(sunriseLight)

  // ===== COZY BEIJING WOODEN FLOOR & GRAND HALL WALLS (56 x 52) =====
  const floorTex=paintRect(512,512,c=>{
    c.fillStyle='#c4956a';c.fillRect(0,0,512,512)
    for(let y=0;y<512;y+=64){
      c.fillStyle=y%128===0?'#cf9f72':'#bc8c62'
      c.fillRect(0,y,512,60)
      c.fillStyle='#966b46';c.fillRect(0,y+60,512,4)
    }
  })
  floorTex.wrapS=floorTex.wrapT=T.RepeatWrapping;floorTex.repeat.set(6,6)
  B(scene,new T.MeshStandardMaterial({map:floorTex,roughness:.62}),0,-.25,0,56,.5,52,0).castShadow=false

  // Soft Cream-Gold Center Living Rug!
  const rugTex=paintRect(512,512,c=>{
    c.fillStyle='#f7e6c4';c.fillRect(0,0,512,512)
    c.strokeStyle='#d6586e';c.lineWidth=18;c.strokeRect(24,24,464,464)
    c.strokeStyle='#e8a954';c.lineWidth=8;c.strokeRect(52,52,408,408)
  })
  B(scene,new T.MeshStandardMaterial({map:rugTex,roughness:.92}),0,.03,8.5,14,.06,10,0).castShadow=false

  // Warm Pastel Wallpaper Side & North Walls
  const wallMat=new T.MeshStandardMaterial({color:0x423861,roughness:.85})
  B(scene,wallMat,-28.2,10,0,.6,22,52,0)
  B(scene,wallMat,28.2,10,0,.6,22,52,0)
  // North wall flanks around the Grand Sunrise Window!
  B(scene,wallMat,-18.5,10,-25.8,19,22,.8,0)
  B(scene,wallMat,18.5,10,-25.8,19,22,.8,0)
  B(scene,wallMat,0,18.5,-25.8,18,5.5,.8,0)

  // ===== GRAND 6:00 AM SUNRISE BAY WINDOW + VELVET CURTAINS + COZY BEIJING FAMILY SOFA! =====
  // Glowing Beijing Dawn Sky outside the North Bay Window!
  const dawnWindowTex=paintRect(512,512,c=>{
    const g=c.createLinearGradient(0,0,0,512)
    g.addColorStop(0,'#526bb8')
    g.addColorStop(.45,'#f09b7d')
    g.addColorStop(.82,'#ffd888')
    g.addColorStop(1,'#fff7d6')
    c.fillStyle=g;c.fillRect(0,0,512,512)
    // Rising Golden Sun disc!
    c.fillStyle='rgba(255,250,210,0.92)'
    c.beginPath();c.arc(256,340,78,0,PI*2);c.fill()
    // Warm Beijing roofline silhouettes
    c.fillStyle='rgba(92,58,76,0.45)'
    c.fillRect(0,415,512,97)
    for(let i=0;i<9;i++)c.fillRect(i*60,370+(i%3)*22,42,80)
  })
  const bayWindow=new T.Mesh(new T.PlaneGeometry(18.5,16),new T.MeshBasicMaterial({map:dawnWindowTex}))
  bayWindow.position.set(0,8.2,-26.3);scene.add(bayWindow)

  // Massive Crimson Velvet Sunrise Curtains (closed during 5:00-5:55 AM, sweep wide open at 6:00 AM Finale!)
  const curtainMat=new T.MeshStandardMaterial({color:0x9e233b,roughness:.72})
  const curtainL=B(scene,curtainMat,-4.5,8.2,-25.1,9.4,15.6,.5,.12)
  const curtainR=B(scene,curtainMat,4.5,8.2,-25.1,9.4,15.6,.5,.12)
  // Golden curtain rod
  D(scene,0xffd770,0,16.1,-24.9,.22,21).rotation.z=PI/2

  // Cozy Iconic Beijing Family Sofa right beneath the Sunrise Window (0, 0, -21.2) — where Bubu & Bear Brother reunite for Photo #2!
  const sofa=G(scene,0,0,-21.2)
  const sofaMat=new T.MeshStandardMaterial({color:0x364d75,roughness:.85})
  const cushionMat=new T.MeshStandardMaterial({color:0x4a6696,roughness:.88})
  B(sofa,sofaMat,0,.65,0,7.8,1.3,3.0,.24)
  B(sofa,cushionMat,0,1.42,.15,7.0,.45,2.4,.18)
  B(sofa,sofaMat,0,2.2,-1.25,7.8,2.2,.65,.22)
  for(const s of [-1,1])B(sofa,sofaMat,s*3.75,1.45,0,.7,1.9,3.0,.18)
  // Throw pillows
  O(sofa,0xffc96b,-2.4,1.95,-.55,.65,.55,.35)
  O(sofa,0xff829c,2.4,1.95,-.55,.65,.55,.35)
  addSolid(0,-21.2,7.8,3.0,1.72,0,'familySofa')

  // ===== GIANT HALLWAY GRANDFATHER CLOCK (Center-North High Wall: 0, 14.5, -24.2 -> shows real 5:00 -> 6:00 AM!) =====
  const clockGroup=G(scene,0,13.6,-24.2)
  const clockFaceTex=paintRect(512,512,c=>{
    c.fillStyle='#fff9eb';c.beginPath();c.arc(256,256,244,0,PI*2);c.fill()
    c.strokeStyle='#d49b42';c.lineWidth=22;c.stroke()
    c.fillStyle='#3b2730';c.font='bold 42px serif';c.textAlign='center';c.textBaseline='middle'
    for(let h=1;h<=12;h++){
      const a=(h/12)*PI*2-PI/2
      c.fillText(String(h),256+cos(a)*182,256+sin(a)*182)
    }
    c.fillStyle='#c81f38';c.font='bold 30px sans-serif'
    c.fillText('北京清晨',256,348)
  })
  const clockFace=new T.Mesh(new T.CircleGeometry(2.55,32),new T.MeshBasicMaterial({map:clockFaceTex}))
  clockGroup.add(clockFace)
  const hourHand=G(clockGroup,0,0,.08)
  B(hourHand,0x2e1f2b,0,.62,0,.18,1.35,.06,.02)
  const minHand=G(clockGroup,0,0,.13)
  B(minHand,0xc81f38,0,.92,0,.12,1.95,.05,.02)

  // ===== WING 1 (EAST): CLOCKWORK GEAR HALL — TIME-FREEZE (T) + BUBU DANDELION GLIDE! =====
  // Raised East Entry Step (11.5, y=2.0, z=7.0)
  B(scene,0x594a7a,11.5,1.0,7.0,5.2,2.0,5.2,.16)
  addSolid(11.5,7.0,5.2,5.2,2.05,0,'eastStep')

  // Moving Toy-Block Elevator #1 (17.5, y oscillates 1.8 <-> 7.6, z=7.0) — FREEZABLE WITH T!
  const elevator1=G(scene,17.5,2.2,7.0)
  B(elevator1,0xf5bc4c,0,0,0,4.2,.55,4.2,.12)
  B(elevator1,0xffe8a8,0,.3,0,3.6,.08,3.6,.04)
  const elev1Box=addSolid(17.5,7.0,4.2,4.2,2.55,1.9,'elevator1')

  // Giant Swinging Golden Clock Pendulum spanning East Gallery (20.5, z=1.5) — FREEZABLE WITH T!
  const pendulumPivot=G(scene,20.5,14.5,1.2)
  D(pendulumPivot,0xd9a148,0,-5.0,0,.18,10.0)
  const pendulumBob=D(pendulumPivot,0xffce54,0,-10.0,0,1.55,.45)
  pendulumBob.rotation.x=PI/2

  // 2 Orbiting/Sliding Golden Clockwork Gear Platforms across East Canyon (y=7.2) — FREEZABLE WITH T!
  const gear1=makeGearPlatform(scene,20.5,7.2,1.2,2.6,0xe0a642)
  const gear1Box=addSolid(20.5,1.2,5.2,5.2,7.5,6.8,'gear1')
  const gear2=makeGearPlatform(scene,20.5,7.2,-6.0,2.6,0x5ec7d4)
  const gear2Box=addSolid(20.5,-6.0,5.2,5.2,7.5,6.8,'gear2')

  // East Warm Morning Updraft Column (20.5, -10.5) -> lifts Bubu gliding up to East Music-Box Gallery!
  const eastUpdraftRibbons=[]
  for(let i=0;i<4;i++){
    const r=new T.Mesh(new T.TorusGeometry(2.4+i*.25,.08,6,24),glowMat(0xffe694,.58))
    r.rotation.x=PI/2;r.position.set(20.5,6.5+i*2.0,-10.5)
    scene.add(r);eastUpdraftRibbons.push(r)
  }
  updrafts.push({x:20.5,z:-10.5,minY:6.0,maxY:13.8,r:3.4,ribbons:eastUpdraftRibbons})

  // East High Music-Box Gallery (20.5, y=9.2, z=-16.8) holding Golden Dawn Key #1!
  B(scene,0x5a4878,20.5,4.6,-16.8,9.2,9.2,7.8,.22)
  B(scene,0xffd786,20.5,9.26,-16.8,8.6,.18,7.2,.08)
  addSolid(20.5,-16.8,9.2,7.8,9.38,0,'eastGallery')
  const dawnKey1=G(scene,20.5,10.8,-17.5)
  O(dawnKey1,glowMat(0xffe070,.95),0,0,0,.62)
  const k1Ring=new T.Mesh(new T.TorusGeometry(1.1,.12,8,24),glowMat(0x7af5ff,.9))
  dawnKey1.add(k1Ring)

  // ===== WING 2 (WEST): TRUE 3D UPSIDE-DOWN GRAVITY HALL (CEILING LIVING ROOM AT y=12.4!) =====
  // Glowing Violet Gravity Inversion Pad on Floor (-15.5, 0, 8.5)!
  D(scene,0x49356e,-15.5,.12,8.5,2.2,.24)
  const gravPadFloor=D(scene,0xb878ff,-15.5,.34,8.5,1.8,.22)
  const gravFloorRing=new T.Mesh(new T.TorusGeometry(2.0,.1,8,28),glowMat(0xd4a6ff,.9))
  gravFloorRing.rotation.x=PI/2;gravFloorRing.position.set(-15.5,.52,8.5);scene.add(gravFloorRing)

  const gravSignTex=paintRect(256,128,c=>{
    c.fillStyle='#2a1a4a';c.fillRect(0,0,256,128)
    c.strokeStyle='#c98cff';c.lineWidth=8;c.strokeRect(6,6,244,116)
    c.fillStyle='#e8c4ff';c.font='bold 34px sans-serif';c.textAlign='center'
    c.fillText('🙃 重力倒转垫',128,54)
    c.fillStyle='#fff6ff';c.font='bold 22px sans-serif'
    c.fillText('按 E 翻转走到天花板！',128,98)
  })
  const gravSign=new T.Mesh(new T.PlaneGeometry(2.8,1.4),new T.MeshBasicMaterial({map:gravSignTex}))
  gravSign.position.set(-15.5,2.2,5.6);scene.add(gravSign)

  // TRUE 3D UPSIDE-DOWN CEILING LIVING ROOM WALKWAY (x ∈ [-24, -12], z ∈ [-19, +12], ceiling surface y = 12.6!)
  // South Inverted Ceiling Deck (-18.0, y=12.8, z=4.5, w=11, d=14 -> z ∈ [-2.5, 11.5])
  B(scene,0x6e5494,-18.0,12.9,4.5,11.0,.6,14.0,.14)
  // Upside-down plush rug & upside-down coffee table hanging from the ceiling for unforgettable *Mario Odyssey* orientation!
  B(scene,0xff96ab,-18.0,12.56,5.5,6.4,.08,5.0,0).castShadow=false
  B(scene,0x9e6a46,-18.0,11.85,1.2,3.4,1.3,2.2,.12) // Upside-down table!
  // North Inverted Ceiling Deck (-18.0, y=12.8, z=-13.8, w=11, d=11 -> z ∈ [-19.3, -8.3]) — separated by a 5.8m ceiling gap!
  B(scene,0x6e5494,-18.0,12.9,-13.8,11.0,.6,11.0,.14)
  // Upside-down glowing Crystal Chandelier hanging in the gap (-18.0, y=10.6, z=-5.4) — Mengmeng F hook OR Bunny double-jump!
  const chandelier=G(scene,-18.0,11.0,-5.4)
  D(chandelier,0xffd770,0,1.2,0,.15,2.4)
  const chRing=new T.Mesh(new T.TorusGeometry(1.4,.12,8,24),new T.MeshStandardMaterial({color:0xffd770,metalness:.5,roughness:.3}))
  chRing.rotation.x=PI/2;chandelier.add(chRing)
  for(let i=0;i<6;i++){
    const a=(i/6)*PI*2
    O(chandelier,glowMat(0xfff4bd,.95),cos(a)*1.4,-.15,sin(a)*1.4,.22).castShadow=false
  }

  // Golden Dawn Key #2 hanging upside-down on North Inverted Ceiling Deck (-18.0, y=11.0, z=-16.5)!
  const dawnKey2=G(scene,-18.0,11.0,-16.5)
  O(dawnKey2,glowMat(0xdc9eff,.95),0,0,0,.62)
  const k2Ring=new T.Mesh(new T.TorusGeometry(1.1,.12,8,24),glowMat(0xffe194,.9))
  dawnKey2.add(k2Ring)

  // Return Gravity Pad on North Inverted Ceiling Deck (-18.0, y=12.45, z=-11.2) — flips player smoothly right-side up!
  const gravPadCeil=D(scene,0x78f0ff,-18.0,12.48,-11.2,1.8,.22)

  // ===== WING 3 (NORTH CENTER): 4-HERO GRAND CO-OP CURTAIN STAGE (Strict Unlocks Once Both Dawn Keys Found!) =====
  // Glowing energy barrier protecting North Stage floor across full width (y = 0..6.2 — leaves East Gears y=7.2 & West Ceiling y=12.6 100% unobstructed!)
  const stageBarrierMat=new T.MeshStandardMaterial({color:0xffe294,transparent:true,opacity:.22,roughness:.1})
  const stageBarrier=B(scene,stageBarrierMat,0,3.1,-6.2,54.0,6.2,.45,0)
  stageBarrier.castShadow=false
  const stageBlocker=addSolid(0,-6.2,55.0,1.0,6.3,0,'stageBarrier')

  // North Grand 4-Hero Stage Platforms (behind z = -6.2):
  // 1) Left High Pink Pedestal Platform (-9.2, y=4.6, z=-13.8) -> Bunny Super Double-Jump!
  B(scene,0x8a486e,-9.2,2.3,-13.8,4.6,4.6,4.6,.18)
  addSolid(-9.2,-13.8,4.6,4.6,4.65,0,'bunnyStage')
  // 2) Right High Crimson Pedestal Platform (+9.2, y=4.6, z=-13.8) -> Bubu Dandelion Glide via Central Updraft!
  B(scene,0x9c3d4f,9.2,2.3,-13.8,4.6,4.6,4.6,.18)
  addSolid(9.2,-13.8,4.6,4.6,4.65,0,'bubuStage')
  // Central Golden Updraft between floor & Bubu Stage (4.8, -11.2)
  const centerUpdraftRibbons=[]
  for(let i=0;i<4;i++){
    const r=new T.Mesh(new T.TorusGeometry(2.0+i*.22,.07,6,24),glowMat(0xffb8c6,.52))
    r.rotation.x=PI/2;r.position.set(4.8,1.0+i*1.8,-11.2)
    scene.add(r);centerUpdraftRibbons.push(r)
  }
  updrafts.push({x:4.8,z:-11.2,minY:.5,maxY:8.5,r:3.0,ribbons:centerUpdraftRibbons})

  // 3) Center High Blue Mengmeng Balcony Deck (0, y=5.2, z=-15.2) -> Mengmeng White Hoodie Strings (F)!
  B(scene,0x3c629e,0,5.0,-15.2,5.0,.45,4.0,.14)
  addSolid(0,-15.2,5.0,4.0,5.26,4.7,'mengStage')

  // 4) Heavy Golden Clock Weight on Stage Floor (-3.5, 0, -9.8) -> Bear Brother carries to Amber Pedestal (-4.2, 0, -14.8)!
  const clockWeight=G(scene,-3.5,0,-9.8)
  B(clockWeight,0xd99a36,0,.72,0,1.5,1.44,1.5,.16)
  B(clockWeight,0xfff3c8,0,.72,0,1.58,.24,1.58,.04)

  // The 4 Family Heart Pedestals (index matches hero ID: 0=Mengmeng, 1=Bubu, 2=Bunny, 3=Bear Brother!)
  const pedestals=[
    makeHeartPedestal(scene,0,5.26,-15.2,0x58c2ff,'萌萌 · 蓝心台'),
    makeHeartPedestal(scene,9.2,4.65,-13.8,0xff5978,'布布 · 红心台'),
    makeHeartPedestal(scene,-9.2,4.65,-13.8,0xff9cc2,'跳跳 · 粉心台'),
    makeHeartPedestal(scene,-4.2,0,-14.8,0xffc24d,'熊哥哥 · 金心台')
  ]

  // ===== MENGMENG EXCLUSIVE WHITE HOODIE STRING HOOKS! =====
  function addHook(id,x,y,z,kind,label,radius=11.5){
    const node=G(scene,x,y,z)
    O(node,glowMat(0x9cf0ff),0,0,0,.28).castShadow=false
    const ring=new T.Mesh(new T.TorusGeometry(.56,.08,8,24),glowMat(0xfff1a8,.95))
    node.add(ring)
    hooks.push({id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius})
  }
  // Hook 1: Inverted Ceiling Chandelier Hook (-18.0, 10.6, -5.4) — swings Mengmeng across ceiling gap!
  addHook('ceil-hook',-18.0,10.6,-5.4,'ceilSwing','萌萌倒转白帽绳荡过水晶吊灯！',12.0)
  // Hook 2: Swing onto Center High Blue Mengmeng Pedestal (0, 6.8, -13.4) — active once North Stage opens!
  addHook('meng-stage-hook',0,6.8,-13.4,'stageSwing','萌萌白帽绳荡上中央蓝心台',11.5)
  hooks.find(h=>h.id==='meng-stage-hook').active=false
  // Hook 3: GRAND 6:00 AM SUNRISE CURTAIN CORD (0, 7.4, -22.6) — active once ALL 4 Pedestals are lit!
  addHook('sunrise-cord',0,7.4,-22.6,'finale','拉开清晨六点金色窗帘 · 迎接布布大团圆！！',24.0)
  hooks.find(h=>h.id==='sunrise-cord').active=false

  // ===== 6 HIDDEN RED-RIBBON BUTTONS =====
  const btnSpecs=[
    {id:0,x:11.5,y:2.95,z:7.0,label:'东侧时钟台阶上的红丝带纽扣'},
    {id:1,x:20.5,y:12.4,z:-10.5,label:'东侧金光上升气流高空的纽扣（布布滑翔！）'},
    {id:2,x:-18.0,y:11.5,z:5.5,label:'西侧倒转天花板地毯上的红丝带纽扣（倒走天花板！）'},
    {id:3,x:-18.0,y:11.2,z:-5.4,label:'水晶吊灯正下方的倒转纽扣'},
    {id:4,x:4.8,y:7.6,z:-11.2,label:'北舞台上升气流里的红丝带纽扣'},
    {id:5,x:0,y:2.65,z:-21.2,label:'北京家客厅温暖沙发上的红丝带纽扣'}
  ]
  for(const sp of btnSpecs){
    const mesh=makeButtonToken(scene,sp.x,sp.y,sp.z)
    buttons.push({...sp,baseY:sp.y,mesh,collected:false})
  }

  // ===== 2 CHERISHED POLAROIDS (Real Photo #2 stays 100% unspoiled until 06:00 AM Reunion!) =====
  const eastPhoto=makePolaroid3D(scene,23.2,10.3,-19.2,bubuSydneyUrl,-.45)
  const westPhoto=makePolaroid3D(scene,-21.8,11.2,-17.8,makePostcardTexture('dawn-clock'),.45)

  // Floating Golden Sunrise Dust Motes!
  const motes=[]
  const moteGeo=new T.SphereGeometry(.09,6,6)
  const moteMat=glowMat(0xffe69c,.78)
  for(let i=0;i<64;i++){
    const m=new T.Mesh(moteGeo,moteMat)
    m.position.set((Math.random()-.5)*46,1.2+Math.random()*13,(Math.random()-.5)*44)
    scene.add(m)
    motes.push({m,baseY:m.position.y,ph:Math.random()*PI*2})
  }

  let simTime=0
  let curtainProg=0
  let barrierProg=0
  let pendulumWorldX=20.5,pendulumWorldY=4.5

  return {
    scene,solids,hooks,buttons,updrafts,
    elevator1,elev1Box,gear1,gear1Box,gear2,gear2Box,
    dawnKey1,dawnKey2,gravPadFloor,gravPadCeil,
    stageBarrier,stageBlocker,clockWeight,pedestals,
    eastPhoto,westPhoto,
    get pendulumPos(){return {x:pendulumWorldX,y:pendulumWorldY,z:1.2}},
    update(t,dt,st){
      // Clockwork advances ONLY when NOT Time-Frozen!
      if(!st.timeFrozen){
        simTime+=dt
      }

      // Moving Toy-Block Elevator #1 (freezes cleanly when Time-Frozen!)
      const ey=4.6+sin(simTime*1.15)*2.75
      elevator1.position.y=ey
      elev1Box.min.y=ey-.3;elev1Box.max.y=ey+.32

      // Orbiting / Sliding Golden Gear Platforms #1 & #2!
      const gx1=20.5+sin(simTime*1.35)*3.2
      const gx2=20.5-sin(simTime*1.35)*3.2
      gear1.position.x=gx1;gear1.rotation.y=simTime*1.6
      gear1Box.min.x=gx1-2.6;gear1Box.max.x=gx1+2.6
      gear2.position.x=gx2;gear2.rotation.y=-simTime*1.6
      gear2Box.min.x=gx2-2.6;gear2Box.max.x=gx2+2.6

      // Giant Swinging Pendulum Blade
      const pAng=sin(simTime*1.9)*.62
      pendulumPivot.rotation.z=pAng
      pendulumWorldX=20.5+sin(pAng)*10.0
      pendulumWorldY=14.5-cos(pAng)*10.0

      // Grandfather Clock Hands reflect real Story Progress: 5:00 -> 5:20 -> 5:40 -> 5:55 -> 6:00 AM!
      const mins=st.completed?60:(st.keysFound===0?0:st.keysFound===1?20:st.allPedestalsLit?58:42)
      const targetMinAngle=-(mins/60)*PI*2
      const targetHourAngle=-((5+mins/60)/12)*PI*2
      minHand.rotation.z=T.MathUtils.damp(minHand.rotation.z,targetMinAngle,4,dt)
      hourHand.rotation.z=T.MathUtils.damp(hourHand.rotation.z,targetHourAngle,4,dt)

      // North Stage Barrier dissolves smoothly once BOTH Dawn Keys unlocked!
      const stageUnlocked=(st.dawnKey1&&st.dawnKey2)
      if(stageUnlocked&&barrierProg<1){
        barrierProg=min(1,barrierProg+dt*1.5)
        stageBarrier.position.y=4.5+barrierProg*10
        stageBarrierMat.opacity=.26*(1-barrierProg)
        if(barrierProg>.5){
          stageBlocker.min.set(999,999,999);stageBlocker.max.set(999,999,999)
        }
      }
      stageBarrier.visible=barrierProg<1

      // Dawn Keys bob & disappear once collected
      dawnKey1.visible=!st.dawnKey1
      dawnKey2.visible=!st.dawnKey2
      if(dawnKey1.visible){dawnKey1.rotation.y=t*2;k1Ring.rotation.x=t*2.4}
      if(dawnKey2.visible){dawnKey2.rotation.y=-t*2;k2Ring.rotation.x=t*2.4}

      // Gravity pads pulse
      gravFloorRing.rotation.z=t*2
      gravFloorRing.scale.setScalar(1+.06*sin(t*4))

      // Pedestal glowing beacons
      for(const ped of pedestals){
        ped.topMat.emissiveIntensity=ped.lit?1.3+.2*sin(t*5):.22
        ped.beam.material.opacity=T.MathUtils.damp(ped.beam.material.opacity,ped.lit?.32:0,6,dt)
      }

      // Hooks availability (disable meng-stage-hook once all 4 pedestals lock in so F always targets sunrise-cord!)
      const mHook=hooks.find(h=>h.id==='meng-stage-hook')
      if(mHook)mHook.active=(stageUnlocked&&!st.allPedestalsLit&&!st.completed)
      const sHook=hooks.find(h=>h.id==='sunrise-cord')
      if(sHook){
        sHook.active=(st.allPedestalsLit&&!st.completed)
        if(sHook.active)sHook.ring.scale.setScalar(1.45+.18*sin(t*5))
      }

      // Updraft rings rise smoothly
      for(const u of updrafts){
        u.ribbons.forEach((r,i)=>{
          const frac=((t*.55+i/u.ribbons.length)%1)
          r.position.y=u.minY+frac*(u.maxY-u.minY)
          r.scale.setScalar(.75+sin(frac*PI)*.42)
          r.material.opacity=sin(frac*PI)*.55
        })
      }

      // 6:00 AM Velvet Curtains Sweep Wide Open & Golden Beijing Sunrise Floods the Room!
      if(st.completed&&curtainProg<1){
        curtainProg=min(1,curtainProg+dt*.65)
        curtainL.position.x=-4.5-curtainProg*6.2
        curtainL.scale.x=1-curtainProg*.55
        curtainR.position.x=4.5+curtainProg*6.2
        curtainR.scale.x=1-curtainProg*.55
      }

      // Dynamic Sky & Lighting (Pre-Dawn <-> Golden Time-Freeze <-> Radiant 6:00 AM Sunrise!)
      const targetBg=st.completed?skySunrise:(st.timeFrozen?skyFreeze:skyPreDawn)
      scene.background.lerp(targetBg,min(1,dt*3.0))
      scene.fog.color.copy(scene.background)
      hemi.intensity=T.MathUtils.damp(hemi.intensity,st.completed?2.15:st.timeFrozen?1.15:1.38,3,dt)
      sun.intensity=T.MathUtils.damp(sun.intensity,st.completed?2.45:1.45,3,dt)
      sunriseLight.intensity=T.MathUtils.damp(sunriseLight.intensity,st.completed?190:40,2.5,dt)

      // Motes float gently (slow down during Time-Freeze!)
      for(const mt of motes){
        if(!st.timeFrozen){
          mt.m.position.y=mt.baseY+sin(t*1.2+mt.ph)*.55
        }
      }

      eastPhoto.visible=!st.photoEast
      westPhoto.visible=!st.photoWest
      if(eastPhoto.visible)eastPhoto.rotation.y=-.45+sin(t*1.5)*.14
      if(westPhoto.visible)westPhoto.rotation.y=.45+sin(t*1.5)*.14

      for(const h of hooks){
        h.node.visible=h.active
        if(h.active)h.ring.rotation.y=t*2.4
      }
      for(const bt of buttons){
        bt.mesh.visible=!bt.collected
        if(bt.mesh.visible){
          bt.mesh.rotation.y=t*2.5
          bt.mesh.position.y=bt.baseY+sin(t*3+bt.id)*.16
        }
      }
    }
  }
}
