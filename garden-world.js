import * as T from 'three'
import {group as G,box as B,ball as O,disc as D} from './art.js'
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

// Sculpted Giant Terracotta Flowerpot!
function makeTerracottaPot(parent,x,y,z,rTop=2.4,h=3.2){
  const terra=new T.MeshStandardMaterial({color:0xc96844,roughness:.76})
  const soil=new T.MeshStandardMaterial({color:0x4a3225,roughness:.92})
  const root=G(parent,x,y,z)
  const body=new T.Mesh(new T.CylinderGeometry(rTop,rTop*.72,h,24),terra)
  body.position.y=h/2;body.castShadow=body.receiveShadow=true
  root.add(body)
  const rim=new T.Mesh(new T.CylinderGeometry(rTop*1.08,rTop*1.02,h*.22,24),terra)
  rim.position.y=h-.22;rim.castShadow=rim.receiveShadow=true
  root.add(rim)
  D(root,soil,0,h-.06,0,rTop*.92,.14)
  return root
}

// Sculpted Giant Red-Spotted Toadstool Mushroom (doubles as Bouncy Pad OR Rain Shelter Canopy!)
function makeMushroom(parent,x,y,z,capR=2.2,stemH=2.4,capCol=0xe04a5a){
  const root=G(parent,x,y,z)
  const stem=new T.Mesh(new T.CylinderGeometry(capR*.22,capR*.32,stemH,14),new T.MeshStandardMaterial({color:0xfff2dc,roughness:.75}))
  stem.position.y=stemH/2;stem.castShadow=stem.receiveShadow=true
  root.add(stem)
  const capPivot=G(root,0,stemH,0)
  const capGeo=new T.SphereGeometry(capR,20,12,0,PI*2,0,PI*.52)
  const cap=new T.Mesh(capGeo,new T.MeshStandardMaterial({color:capCol,roughness:.45}))
  cap.scale.set(1,.58,1);cap.castShadow=cap.receiveShadow=true
  capPivot.add(cap)
  // Cream underside gills
  D(capPivot,0xfdecc8,0,.04,0,capR*.92,.12)
  // Cute white polka-dot spots on cap!
  for(let i=0;i<7;i++){
    const a=i*(PI*2/7)+.25
    const r=capR*(i%2===0?.48:.7)
    const sy=capR*.58*cos(r/capR*1.15)
    O(capPivot,0xfffbf0,cos(a)*r,sy+.04,sin(a)*r,capR*.13,capR*.07,capR*.13).castShadow=false
  }
  return {root,capPivot,capR,stemH}
}

// Friendly Giant Garden Snail「慢吞吞快递」with Cozy Rain-Proof Spiral Shell!
function buildSnail(parent,x,y,z){
  const root=G(parent,x,y,z)
  const bodyMat=new T.MeshStandardMaterial({color:0xf4d89a,roughness:.7})
  const shellMat=new T.MeshStandardMaterial({color:0xc97b42,roughness:.45})
  const stripeMat=new T.MeshStandardMaterial({color:0xffe2a4,roughness:.5})
  // Soft elongated body
  O(root,bodyMat,0,.48,0,.85,.46,2.1)
  // Head & cute wiggly eye-stalks
  const head=G(root,0,.85,1.6)
  O(head,bodyMat,0,0,0,.62,.52,.65)
  const stalks=[]
  for(const s of [-1,1]){
    const st=G(head,s*.24,.38,.2)
    D(st,bodyMat,0,.35,0,.07,.7)
    O(st,0x221b22,0,.72,.04,.13)
    O(st,0xffffff,-.03,.76,.12,.04).castShadow=false
    stalks.push(st)
  }
  // Giant sculpted spiral shell seat (wide flat top cushion so Bubu & Mengmeng ride without clipping!)
  const shell=G(root,0,1.55,-.35)
  const shMesh=new T.Mesh(new T.CylinderGeometry(1.25,1.25,1.5,24),shellMat)
  shMesh.rotation.z=PI/2;shMesh.castShadow=shMesh.receiveShadow=true
  shell.add(shMesh)
  for(const s of [-1,1]){
    const spiral=new T.Mesh(new T.TorusGeometry(.72,.13,8,24),stripeMat)
    spiral.rotation.y=PI/2;spiral.position.set(s*.76,0,0)
    shell.add(spiral)
  }
  // Cozy mossy ride saddle + tiny glowing leaf awning on shell!
  D(shell,0x79cf78,0,1.22,0,.95,.18)
  return {root,head,stalks,shell}
}

// Sculpted Glowing Copper Balcony Lantern!
function buildLantern(parent,x,y,z,idx){
  const root=G(parent,x,y,z)
  const copper=new T.MeshStandardMaterial({color:0x8c5b3c,roughness:.42,metalness:.45})
  D(root,copper,0,1.25,0,.12,2.5)
  const coreMat=new T.MeshStandardMaterial({color:0x5e708a,emissive:0x1a263b,emissiveIntensity:.4,roughness:.25})
  const core=new T.Mesh(new T.CylinderGeometry(.46,.38,.95,12),coreMat)
  core.position.y=2.55;root.add(core)
  const roof=new T.Mesh(new T.ConeGeometry(.75,.48,12),copper)
  roof.position.y=3.22;root.add(roof)
  const light=new T.PointLight(0xffcf70,0,16,1.4)
  light.position.set(0,2.6,0);root.add(light)
  const halo=O(root,glowMat(0xffe08a,.0),0,2.6,0,.95)
  halo.castShadow=false
  return {id:idx,root,pos:new T.Vector3(x,y,z),coreMat,light,halo,lit:false}
}

// Giant Dandelion Puff (glowing silky parachute dome!)
function makeDandelionStem(parent,x,y,z,h=2.2){
  const root=G(parent,x,y,z)
  D(root,0x5da85c,0,h/2,0,.1,h)
  const puff=G(root,0,h+.55,0)
  O(puff,glowMat(0xfffaf0,.86),0,0,0,.78).castShadow=false
  O(puff,glowMat(0xffe48f,.42),0,0,0,1.08).castShadow=false
  return {root,puff}
}

// Hanging Copper Wind Chimes (delightful interactive Beijing balcony prop!)
function buildWindChimes(parent,x,y,z){
  const root=G(parent,x,y,z)
  const copper=new T.MeshStandardMaterial({color:0xd89e52,roughness:.32,metalness:.55})
  D(root,copper,0,0,0,.85,.12)
  const pipes=[]
  for(let i=0;i<6;i++){
    const a=i*(PI*2/6)
    const len=1.2+(i%3)*.38
    const p=D(root,copper,cos(a)*.55,-len/2-.15,sin(a)*.55,.075,len)
    pipes.push(p)
  }
  const clapper=O(root,0xe84b62,0,-1.85,0,.22)
  return {root,pipes,clapper,swing:0}
}

export function buildGardenWorld(){
  const scene=new T.Scene()
  const skyClear=new T.Color(0x283566)
  const skyRain=new T.Color(0x16223d)
  const skyDawn=new T.Color(0x52457a)
  scene.background=skyClear.clone()
  scene.fog=new T.FogExp2(0x283566,.0095)

  const solids=[]
  const hooks=[]
  const buttons=[]
  const mushrooms=[]   // {pos, capR, topY, capPivot, bounce, shelterR, shelterY}
  const updrafts=[]    // {x, z, minY, maxY, r, ribbons[]}
  const shelters=[]    // {x, z, r, topY}
  const addSolid=(x,z,w,d,h,low=0,tag='')=>{
    const b=new T.Box3(new T.Vector3(x-w/2,low,z-d/2),new T.Vector3(x+w/2,h,z+d/2))
    b.tag=tag
    solids.push(b)
    return b
  }

  // ===== 4:30 AM Beijing Pre-Dawn Lighting =====
  const hemi=new T.HemisphereLight(0xc8dcff,0x634b44,1.35)
  scene.add(hemi)
  const dawnSun=new T.DirectionalLight(0xffcfa6,1.35)
  dawnSun.position.set(18,28,16)
  dawnSun.castShadow=true;dawnSun.shadow.mapSize.set(2048,2048)
  Object.assign(dawnSun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,far:95})
  dawnSun.shadow.normalBias=.03
  scene.add(dawnSun)

  const homeWindowGlow=new T.PointLight(0xffcb78,120,32,1.3)
  homeWindowGlow.position.set(0,13.5,-19.5)
  scene.add(homeWindowGlow)

  // ===== DISTANT BEIJING 4:30 AM DAWN SKYLINE & RISING ROSE-GOLD HORIZON (South/East/West Backdrop!) =====
  const skyDome=G(scene,0,0,0)
  // Soft glowing rose-gold Beijing pre-dawn horizon band along East/South
  const horizonTex=paintRect(512,256,c=>{
    const g=c.createLinearGradient(0,0,0,256)
    g.addColorStop(0,'rgba(24,33,74,0)')
    g.addColorStop(.55,'rgba(126,88,142,0.5)')
    g.addColorStop(.82,'rgba(244,158,122,0.85)')
    g.addColorStop(1,'rgba(255,214,148,0.95)')
    c.fillStyle=g;c.fillRect(0,0,512,256)
    // Twinkling pre-dawn stars at top
    c.fillStyle='#fffbe8'
    for(let i=0;i<36;i++){
      c.fillRect((i*73)%500,(i*37)%110,2.5,2.5)
    }
  })
  const horizonCyl=new T.Mesh(
    new T.CylinderGeometry(58,58,34,40,1,true),
    new T.MeshBasicMaterial({map:horizonTex,side:T.BackSide,transparent:true,depthWrite:false})
  )
  horizonCyl.position.y=14;skyDome.add(horizonCyl)

  // Distant Beijing neighborhood apartment silhouettes with warm lit morning windows!
  const bldgMat=new T.MeshStandardMaterial({color:0x1b2442,roughness:.85})
  for(let i=0;i<14;i++){
    const ang=(i/14)*PI*1.35-PI*.18
    const dist=44+(i%3)*5
    const bh=14+(i%4)*5.5
    const bx=cos(ang)*dist,bz=sin(ang)*dist
    if(bz<-24)continue // Keep north building wall clear!
    const bw=5.5+(i%2)*2.5
    B(skyDome,bldgMat,bx,bh/2-4,bz,bw,bh,bw,.1).castShadow=false
    // Warm early-bird apartment window dots
    for(let wy=1;wy<bh-4;wy+=3.2){
      if((i+Math.floor(wy))%2===0){
        O(skyDome,glowMat(0xffd788,.85),bx-cos(ang)*(bw*.52),wy,bz-sin(ang)*(bw*.52),.35,.45,.35).castShadow=false
      }
    }
  }

  // ===== BALCONY TERRACE FLOOR & WOODEN DECKING (52 x 48) =====
  const deckTex=paintRect(512,512,c=>{
    c.fillStyle='#6f523d';c.fillRect(0,0,512,512)
    for(let y=0;y<512;y+=64){
      c.fillStyle=y%128===0?'#7b5c45':'#684d39'
      c.fillRect(0,y,512,60)
      c.fillStyle='#4a3425';c.fillRect(0,y+60,512,4)
    }
    // Subtle moss accents along cracks
    c.fillStyle='rgba(104,178,96,0.22)'
    for(let i=0;i<24;i++)c.fillRect((i*97)%490,(i*64)%512,42,6)
  })
  deckTex.wrapS=deckTex.wrapT=T.RepeatWrapping;deckTex.repeat.set(5,5)
  B(scene,new T.MeshStandardMaterial({map:deckTex,roughness:.82}),0,-.25,0,52,.5,48,0).castShadow=false

  // Balcony Wrought-Iron Railings along West, East & South edges (so it truly feels like a high Beijing balcony!)
  const railMat=new T.MeshStandardMaterial({color:0x32425c,roughness:.45,metalness:.5})
  for(const sx of [-25.5,25.5]){
    B(scene,railMat,sx,2.8,2,.25,.25,44,0)
    for(let rz=-18;rz<=22;rz+=3.2)B(scene,railMat,sx,1.4,rz,.16,2.8,.16,0)
  }
  B(scene,railMat,0,2.8,23.5,51.2,.25,.25,0)
  for(let rx=-24;rx<=24;rx+=3.2)B(scene,railMat,rx,1.4,23.5,.16,2.8,.16,0)

  // ===== NORTH APARTMENT FACADE & WARM GLOWING BALCONY HOME DOOR (Top Goal at y=10.5, z=-22.5!) =====
  const wallMat=new T.MeshStandardMaterial({color:0xdcc9b6,roughness:.85})
  B(scene,wallMat,0,11,-24.6,52,24,1.2,0)
  // Cozy Glowing Beijing Living Room Glass Sliding Door at top balcony ledge! (0, 10.6, -23.6)
  const homeDoorGroup=G(scene,0,10.6,-23.5)
  B(homeDoorGroup,0x5a3d2b,0,2.7,0,8.2,5.6,.55,.1) // Wooden frame
  const doorWarmGlow=new T.Mesh(
    new T.PlaneGeometry(7.2,4.8),
    new T.MeshBasicMaterial({color:0xffe4a8})
  )
  doorWarmGlow.position.set(0,2.7,.3);homeDoorGroup.add(doorWarmGlow)
  // Sliding glass door panels (part open at Chapter 5 finale!)
  const doorLeft=B(homeDoorGroup,new T.MeshStandardMaterial({color:0x9bd6ff,transparent:true,opacity:.32,roughness:.1}),-1.8,2.7,.38,3.6,4.8,.12,0)
  const doorRight=B(homeDoorGroup,new T.MeshStandardMaterial({color:0x9bd6ff,transparent:true,opacity:.32,roughness:.1}),1.8,2.7,.38,3.6,4.8,.12,0)
  // Cozy painted sign above home door
  const homeSignTex=paintRect(512,128,c=>{
    c.fillStyle='#3b241c';c.fillRect(0,0,512,128)
    c.strokeStyle='#ffd986';c.lineWidth=8;c.strokeRect(6,6,500,116)
    c.fillStyle='#ffe8a8';c.font='bold 40px sans-serif';c.textAlign='center'
    c.fillText('🏠 萌萌的家 · 阳台推拉门',256,80)
  })
  const homeSign=new T.Mesh(new T.PlaneGeometry(7.6,1.8),new T.MeshBasicMaterial({map:homeSignTex}))
  homeSign.position.set(0,6.65,.35);homeDoorGroup.add(homeSign)

  // ===== AREA 1: TERRACOTTA VALLEY, WATERING CAN, SPROUTING VINE & MOSSY CREEK =====
  // Lush Mossy Dew Creek splitting South Entry (z > 8) from Middle Garden (z < 8)!
  const creekMat=new T.MeshStandardMaterial({color:0x3fa4c9,emissive:0x103c59,emissiveIntensity:.35,roughness:.15,metalness:.2})
  B(scene,creekMat,0,.08,8.0,50,.16,7.4,0).castShadow=false
  // Glowing ripples in creek
  const creekRipples=[...Array(6)].map((_,i)=>{
    const r=new T.Mesh(new T.RingGeometry(.45,.62,20),glowMat(0xc4f6ff,.5))
    r.rotation.x=-PI/2;r.position.set(-16+i*6.5,.18,8.0+(i%2===0?-1.2:1.2))
    scene.add(r);return r
  })

  // Brass Garden Watering Faucet & Tilting Watering Can at West Terracotta Deck (-13.5, 0, 15.5)
  makeTerracottaPot(scene,-15.5,0,16.5,2.5,2.6)
  addSolid(-15.5,16.5,4.8,4.8,2.65,0,'potW')
  const waterCan=G(scene,-11.2,3.4,14.8)
  D(waterCan,0x49b89c,0,0,0,.95,1.6)
  const spout=D(waterCan,0x49b89c,1.15,.25,0,.18,1.5)
  spout.rotation.z=-1.05
  // Water pour stream (visible while watering!)
  const waterStream=D(scene,glowMat(0x7af0ff,.75),-9.4,2.1,14.8,.22,3.6)
  waterStream.visible=false
  // Terracotta Seed Pot receiving water (-9.2, 0, 14.8)
  makeTerracottaPot(scene,-9.2,0,14.8,1.9,1.8)
  addSolid(-9.2,14.8,3.6,3.6,1.85,0,'seedPot')

  // Sprouting Giant Magic Vine Bridge / Stepping Leaves (grows from Seed Pot across to Snail Dock when watered!)
  const sproutGroup=G(scene,-9.2,1.6,14.8)
  const sproutSolids=[]
  const vineSteps=[
    [-6.6,2.1,13.6],
    [-4.2,2.6,12.2],
    [-2.0,2.2,11.6]
  ]
  vineSteps.forEach(([vx,vy,vz])=>{
    const leaf=D(sproutGroup,0x5ad474,vx+9.2,vy-1.6,vz-14.8,1.55,.26)
    leaf.castShadow=true
    const sb=addSolid(vx,vz,3.0,3.0,vy+.13,vy-.3,'vineLeaf')
    sb.min.y=999;sb.max.y=999
    sproutSolids.push({box:sb,y:vy+.13})
  })
  sproutGroup.scale.setScalar(.01)
  sproutGroup.visible=false

  // Glowing Golden Morning Dewberry perched on the middle sprouted vine leaf (-4.2, 3.25, 12.2) — Snail's favorite snack!
  const dewberry=G(scene,-4.2,3.25,12.2)
  O(dewberry,new T.MeshStandardMaterial({color:0xff7b9c,emissive:0xc92852,emissiveIntensity:.7,roughness:.25}),0,0,0,.42)
  O(dewberry,glowMat(0xffe694,.42),0,0,0,.68).castShadow=false
  D(dewberry,0x64d678,0,.46,0,.12,.22)
  dewberry.visible=false

  // Lush decorative Sunflowers, Flowering Bushes & Warm Balcony String Lights!
  const leafMat=new T.MeshStandardMaterial({color:0x4aa854,roughness:.75})
  const bushCoords=[
    [-19,0,19.5],[-12,0,20.5],[9.5,0,19.5],[17.5,0,20.0],[21.5,0,12.5],
    [-21,0,3.5],[21.5,0,-2.0],[-19,6.36,-11.2],[17.8,7.76,-12.0],
    [-8.5,10.65,-16.8],[8.5,10.65,-16.8]
  ]
  bushCoords.forEach(([bx,by,bz],i)=>{
    const bush=G(scene,bx,by,bz)
    O(bush,leafMat,0,.65,0,1.25,.85,1.15)
    O(bush,0x5ec266,.75,.52,.35,.85,.65,.8)
    O(bush,0x3c8f47,-.65,.5,-.3,.9,.65,.85)
    // Bright blooming blossoms tucked into each bush!
    const fCol=[0xff86a2,0xffe066,0xc299ff,0xffaa66][i%4]
    for(let k=0;k<3;k++){
      O(bush,fCol,(k-1)*.58,1.15+(k%2)*.2,(k%2===0?.3:-.25),.28,.2,.28).castShadow=false
    }
  })

  // Giant Sculpted Golden Sunflowers towering beside the Terracotta Pots!
  function makeSunflower(x,y,z,h=5.2,rotY=0){
    const sf=G(scene,x,y,z);sf.rotation.y=rotY
    D(sf,0x499e4e,0,h/2,0,.18,h)
    O(sf,0x5bc261,.65,h*.45,0,.7,.14,.42)
    O(sf,0x5bc261,-.65,h*.62,0,.7,.14,.42)
    const head=G(sf,0,h,.18);head.rotation.x=.22
    D(head,0x5c361e,0,0,0,.95,.28).rotation.x=PI/2
    for(let i=0;i<12;i++){
      const a=(i/12)*PI*2
      O(head,0xffd23f,cos(a)*1.12,sin(a)*1.12,-.05,.42,.24,.12).rotation.z=a
    }
  }
  makeSunflower(-15.5,2.65,16.5,4.2,.55)
  makeSunflower(20.5,0,17.8,5.4,-.5)
  makeSunflower(-17.8,6.36,-11.5,4.6,.35)
  makeSunflower(17.5,7.76,-16.8,4.2,-.4)

  // Warm Hanging Courtyard Fairy-Light Garlands across the Balcony!
  function addFairyStrand(a,b,sag=1.6,n=9){
    const pts=[]
    for(let i=0;i<=n;i++){
      const t=i/n
      const p=new T.Vector3().lerpVectors(a,b,t)
      p.y-=sin(t*PI)*sag
      pts.push(p)
      if(i>0&&i<n){
        O(scene,glowMat(i%2===0?0xffe594:0xffb878,.95),p.x,p.y,p.z,.16).castShadow=false
      }
    }
    const wire=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),20,.035,5,false),new T.MeshBasicMaterial({color:0x3a2e28}))
    scene.add(wire)
  }
  addFairyStrand(new T.Vector3(-24,13.5,-22),new T.Vector3(-5,14.8,-22.5),1.5,8)
  addFairyStrand(new T.Vector3(5,14.8,-22.5),new T.Vector3(24,13.5,-22),1.5,8)
  addFairyStrand(new T.Vector3(-18,10.5,-13),new T.Vector3(-5,12.8,-18),1.4,7)
  addFairyStrand(new T.Vector3(5,12.8,-18),new T.Vector3(18,12.5,-14),1.4,7)

  // Cute Snail Pier Sign beside Creek Bank (-4.2, 0, 12.2)
  const snailSignTex=paintRect(256,128,c=>{
    c.fillStyle='#2a3b2c';c.fillRect(0,0,256,128)
    c.strokeStyle='#a8f09c';c.lineWidth=8;c.strokeRect(6,6,244,116)
    c.fillStyle='#ffe896';c.font='bold 34px sans-serif';c.textAlign='center'
    c.fillText('🐌 蜗牛渡口',128,56)
    c.fillStyle='#e2ffe4';c.font='bold 22px sans-serif'
    c.fillText('浇水唤醒 · 按 E 骑乘',128,98)
  })
  D(scene,0x6e4a30,-4.2,.9,12.4,.12,1.8)
  const snailSign=new T.Mesh(new T.PlaneGeometry(2.3,1.15),new T.MeshBasicMaterial({map:snailSignTex}))
  snailSign.position.set(-4.2,2.05,12.45);scene.add(snailSign)

  // Friendly Giant Garden Snail「慢吞吞快递」at South Creek Bank (-1.0, .1, 11.4) -> carries players smoothly across Creek to (-1.0, .1, 2.2)!
  const snail=buildSnail(scene,-1.0,.1,11.4)
  snail.root.rotation.y=PI*.66 // Friendly 3/4 side view showing cute eye-stalks & spiral shell!

  // Drainage Hollow Terracotta Tunnel (West side -19.5, 0, 15.5) -> Mengmeng Plush Ball Button #0!
  B(scene,0xc96844,-20.5,1.8,14.0,4.6,1.3,3.8,.16)
  addSolid(-20.5,14.0,4.6,3.8,2.45,1.15,'potTunnel')
  for(const sx of [-22.6,-18.4]){
    B(scene,0xa64f32,sx,.58,14.0,.45,1.16,3.6,0)
    addSolid(sx,14.0,.45,3.6,1.16)
  }

  // ===== AREA 2: SUNLIT FLOWER TERRACE, DANDELION WIND CANYON & TRELLIS =====
  // Lush Mossy Stepping Terrace North of Creek (z ∈ [-4, +4])
  B(scene,0x5c9e56,0,.35,.6,24,.7,7.2,.2)
  addSolid(0,.6,24,7.2,.72,0,'midTerrace')
  // Giant Flowerpots decorating East & West Garden!
  makeTerracottaPot(scene,14.5,0,2.5,3.0,3.4)
  addSolid(14.5,2.5,5.8,5.8,3.45,0,'potEast1')
  // Bouncy Red Mushroom Step up to East Pot (11.2, 0, 3.6)
  const mush1=makeMushroom(scene,11.2,0,3.6,1.65,1.45,0xe84a62)
  mushrooms.push({pos:new T.Vector3(11.2,0,3.6),capR:1.65,topY:2.25,capPivot:mush1.capPivot,bounce:18.0,shelterR:0,shelterY:0})
  addSolid(11.2,3.6,3.1,3.1,2.25,1.2,'mushroom')

  // Giant Dandelion Launch Stem atop East Pot (14.5, 3.45, 2.5) — Bubu grabs Dandelion & glides across Wind Canyon!
  const dandy1=makeDandelionStem(scene,14.5,3.45,2.5,1.8)

  // 3 Rising Golden Dawn-Breeze Updraft Columns!
  function addUpdraft(x,z,minY,maxY,r=3.2){
    const ribbons=[]
    for(let i=0;i<4;i++){
      const ring=new T.Mesh(new T.TorusGeometry(r*(.55+.12*i),.07,6,24),glowMat(0xd6fbff,.52))
      ring.rotation.x=PI/2
      ring.position.set(x,minY+i*2.2,z)
      scene.add(ring)
      ribbons.push(ring)
    }
    updrafts.push({x,z,minY,maxY,r,ribbons})
  }
  addUpdraft(17.8,-4.0,1.0,11.5,3.3)   // East Canyon Updraft 1 (lifts Bubu up toward East Trellis!)
  addUpdraft(13.5,-10.5,3.5,13.0,3.4)  // East Canyon Updraft 2 (lifts up to Lantern 2 & Trellis Bridge!)
  addUpdraft(-15.5,-5.5,1.0,11.8,3.3)  // West Mushroom Canyon Updraft (lifts up to West Canopy!)

  // East High Wooden Garden Trellis Deck (14.2, y=7.6, z=-14.5) — holds Wind Chimes + Lantern #2 + Drop-Down Vine Ladder!
  B(scene,0x8c5e3c,14.2,3.8,-14.5,9.0,7.6,7.6,.22)
  B(scene,0x67b562,14.2,7.66,-14.5,8.6,.18,7.2,.08)
  addSolid(14.2,-14.5,9.0,7.6,7.76,0,'eastTrellis')
  // Decorative wooden lattice arch on East Trellis
  for(const lx of [10.0,18.4])B(scene,0x734a2d,lx,10.5,-17.8,.4,5.8,.4,0)
  B(scene,0x734a2d,14.2,13.2,-17.8,8.8,.4,.4,0)
  const windChimes=buildWindChimes(scene,14.2,13.0,-17.5)

  // Drop-Down Vine Ramp from East Trellis down to Middle Terrace (drops when Bubu reaches East Trellis & presses E so Mengmeng can climb too!)
  const vineRampGroup=G(scene,9.2,0,-7.5)
  const vineRampSolids=[]
  for(let i=0;i<7;i++){
    const sy=1.1*(i+1),sz=-3.5-i*1.45
    B(vineRampGroup,0x58c96b,0,sy-.18,sz+7.5,3.4,.36,1.55,.08)
    const sb=addSolid(9.2,sz,3.4,1.55,sy,sy-.4,'vineRamp')
    sb.min.y=999;sb.max.y=999
    vineRampSolids.push({box:sb,y:sy})
  }
  vineRampGroup.visible=false

  // ===== AREA 3: WEST MUSHROOM CANOPY & BAMBOO PIPE (Rain Shelters + Lantern #1!) =====
  // West Terraced Flowerbox Deck (-14.5, y=6.2, z=-13.8)
  B(scene,0x8c5e3c,-14.5,3.1,-13.8,9.8,6.2,8.4,.22)
  B(scene,0x5da85c,-14.5,6.26,-13.8,9.4,.18,8.0,.08)
  addSolid(-14.5,-13.8,9.8,8.4,6.36,0,'westCanopy')

  // Stepping Mushrooms leading up West side (-10.5, 0, -4.5) & (-14.5, 0, -7.8)
  const mush2=makeMushroom(scene,-10.5,0,-4.5,1.9,2.1,0xe85872)
  mushrooms.push({pos:new T.Vector3(-10.5,0,-4.5),capR:1.9,topY:3.0,capPivot:mush2.capPivot,bounce:18.5,shelterR:0,shelterY:0})
  addSolid(-10.5,-4.5,3.6,3.6,3.0,1.8,'mushroom')

  // GIANT RAIN-SHELTER TOADSTOOLS (Wide umbrellas you stand UNDER during Sudden Morning Showers!)
  const shelterSpecs=[
    [-14.5,6.36,-11.5,3.3,3.6,0xe85a6f], // West Canopy Shelter Mushroom
    [13.8,7.76,-12.5,3.1,3.5,0xf28d4b],  // East Trellis Shelter Mushroom
    [-4.5,10.55,-17.5,3.0,3.4,0xe85a6f], // Top Balcony Left Shelter Mushroom
    [4.5,10.55,-17.5,3.0,3.4,0xf28d4b],  // Top Balcony Right Shelter Mushroom
    [0,.72,1.2,3.1,3.4,0x49b89c]         // Mid Terrace Center Shelter Mushroom!
  ]
  for(const [mx,my,mz,mr,mh,mc] of shelterSpecs){
    makeMushroom(scene,mx,my,mz,mr,mh,mc)
    shelters.push({x:mx,y:my,z:mz,r:mr+.35,topY:my+mh+.5})
  }

  // Hollow Green Bamboo Pipe on West Canopy (-17.5, 6.36, -15.5) -> Mengmeng Plush Ball crawls through for Button #3!
  B(scene,0x489c54,-17.6,8.0,-15.5,3.6,1.1,4.6,.18)
  addSolid(-17.6,-15.5,3.6,4.6,8.55,7.48,'bambooPipe')

  // ===== AREA 4: TOP HOME BALCONY LEDGE (0, y=10.55, z=-19.5) — Lantern #3 & Home Door! =====
  B(scene,0x7d583d,0,5.25,-19.6,19.5,10.5,8.2,.24)
  B(scene,0x67b562,0,10.56,-19.6,19.0,.18,7.6,.08)
  addSolid(0,-19.6,19.5,8.2,10.65,0,'topBalcony')

  // Side vine steps from East Trellis (y=7.76) and West Canopy (y=6.36) up to Top Home Balcony (y=10.65)!
  // East Ascent Bridge (smooth <1.0m step-ups!)
  B(scene,0x6bd475,9.6,8.55,-17.5,2.6,.4,3.4,.1);addSolid(9.6,-17.5,2.6,3.4,8.76,8.2,'vineStep')
  B(scene,0x6bd475,8.6,9.5,-18.6,2.6,.4,3.4,.1);addSolid(8.6,-18.6,2.6,3.4,9.72,9.1,'vineStep')
  // West Ascent Bouncy Mushroom (-11.2, 6.36, -17.5) -> comfortable height 8.15m bounces effortlessly onto Top Balcony!
  const mush3=makeMushroom(scene,-11.2,6.36,-17.5,1.8,1.0,0xff758f)
  mushrooms.push({pos:new T.Vector3(-11.2,6.36,-17.5),capR:1.8,topY:8.15,capPivot:mush3.capPivot,bounce:18.5,shelterR:0,shelterY:0})
  addSolid(-11.2,-17.5,3.4,3.4,8.15,7.0,'mushroom')

  // Golden Morning Glory Arch right outside Home Door (0, 10.65, -21.8) — blooms in Duo Finale!
  const archGroup=G(scene,0,10.65,-21.6)
  const flowerArch=new T.Mesh(new T.TorusGeometry(4.4,.28,10,32,PI),new T.MeshStandardMaterial({color:0x4bb35e,roughness:.7}))
  archGroup.add(flowerArch)
  const archBlossoms=[]
  for(let i=0;i<9;i++){
    const a=(i/8)*PI
    const fl=O(archGroup,0xffd764,cos(a)*4.4,sin(a)*4.4,.18,.48,.48,.22)
    fl.scale.setScalar(.2)
    archBlossoms.push(fl)
  }

  // ===== 3 WARM COPPER BALCONY LANTERNS (Light all 3 during the Dawn Rain to unlock Home Door!) =====
  const lanterns=[
    buildLantern(scene,-13.2,6.36,-15.8,0),  // Lantern 1: West Mushroom Canopy
    buildLantern(scene,15.8,7.76,-15.8,1),   // Lantern 2: East Wind-Chime Trellis
    buildLantern(scene,0,10.65,-16.8,2)      // Lantern 3: Top Home Balcony Ledge!
  ]

  // ===== MENGMENG EXCLUSIVE WHITE HOODIE STRING HOOKS! =====
  function addHook(id,x,y,z,kind,label,radius=11.0){
    const node=G(scene,x,y,z)
    O(node,glowMat(0x9cf0ff),0,0,0,.28).castShadow=false
    const ring=new T.Mesh(new T.TorusGeometry(.56,.08,8,24),glowMat(0xfff1a8,.95))
    node.add(ring)
    hooks.push({id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius})
  }
  // Hook 1: Tilt the Brass Watering Can to sprout the Giant Vine Bridge!
  addHook('water-hook',-11.2,4.4,14.8,'pull','萌萌白帽绳拉倾洒水壶，浇出巨藤！',11.5)
  // Hook 2: Swing from Middle Terrace up onto West Mushroom Canopy!
  addHook('west-swing',-11.2,8.4,-10.2,'swing','萌萌白帽绳荡上西侧蘑菇林冠',11.5)
  // Hook 3: Pull the Balcony Door Latch at the Top Ledge (active once all 3 Lanterns lit!)
  addHook('door-latch',0,14.2,-22.2,'finale','萌萌白帽绳拉开阳台门锁，迎接清晨回家！',12.0)
  hooks.find(h=>h.id==='door-latch').active=false

  // ===== 6 HIDDEN RED-RIBBON BUTTONS =====
  const btnSpecs=[
    {id:0,x:-20.5,y:.62,z:14.0,label:'西侧陶土花盆排水暗道里的纽扣（萌萌缩球！）'},
    {id:1,x:-15.5,y:3.5,z:16.5,label:'西侧大花盆泥土上的红丝带纽扣'},
    {id:2,x:17.8,y:8.8,z:-4.0,label:'东侧蒲公英上升气流中的空中纽扣（布布滑翔！）'},
    {id:3,x:-17.6,y:6.95,z:-15.5,label:'西侧空心竹管里的红丝带纽扣（萌萌缩球！）'},
    {id:4,x:13.5,y:11.6,z:-10.5,label:'东侧花架高空风柱里的纽扣（布布滑翔！）'},
    {id:5,x:-7.8,y:11.5,z:-21.5,label:'顶层家门阳台花槽里的红丝带纽扣'}
  ]
  for(const sp of btnSpecs){
    const mesh=makeButtonToken(scene,sp.x,sp.y,sp.z)
    buttons.push({...sp,baseY:sp.y,mesh,collected:false})
  }

  // ===== 2 SPOILER-FREE CHAPTER POSTCARDS =====
  const potPhoto=makePolaroid3D(scene,19.2,1.45,15.5,makePostcardTexture('snail-express'),-.45)
  const trellisPhoto=makePolaroid3D(scene,7.8,11.55,-21.5,makePostcardTexture('balcony-rainbow'),.45)

  // ===== 3D DYNAMIC MORNING RAIN SHOWER PARTICLES & FLOATING GOLDEN POLLEN! =====
  const rainCount=240
  const rainGeo=new T.BufferGeometry()
  const rainArr=new Float32Array(rainCount*6) // line segments!
  const rainPos=[]
  for(let i=0;i<rainCount;i++){
    rainPos.push({x:(Math.random()-.5)*50,y:Math.random()*22,z:(Math.random()-.5)*46})
  }
  rainGeo.setAttribute('position',new T.BufferAttribute(rainArr,3))
  const rainMat=new T.LineBasicMaterial({color:0xa8e8ff,transparent:true,opacity:0})
  const rainLines=new T.LineSegments(rainGeo,rainMat)
  scene.add(rainLines)

  // Floating Golden Dawn Pollen / Fireflies (visible during clear golden intervals & Dawn Finale!)
  const pollenCount=70
  const pollenMeshes=[]
  const pollenGeo=new T.SphereGeometry(.09,6,6)
  const pollenMat=glowMat(0xffe896,.85)
  for(let i=0;i<pollenCount;i++){
    const m=new T.Mesh(pollenGeo,pollenMat)
    m.position.set((Math.random()-.5)*44,1.2+Math.random()*14,(Math.random()-.5)*40)
    scene.add(m)
    pollenMeshes.push({m,baseY:m.position.y,ph:Math.random()*PI*2})
  }

  // Dawn Rainbow Arc (appears across the Beijing sky at Chapter 5 Finale!)
  const rainbowGroup=G(scene,0,10,-28)
  const rbCols=[0xff6b82,0xffb35c,0xffe870,0x70e898,0x6bd4ff,0xb28cff]
  rbCols.forEach((col,i)=>{
    const arc=new T.Mesh(new T.TorusGeometry(24-i*.75,.38,8,48,PI),glowMat(col,.68))
    rainbowGroup.add(arc)
  })
  rainbowGroup.visible=false

  let sproutProg=0,canTilt=0,doorOpenProg=0

  function unlockVineRamp(){
    vineRampGroup.visible=true
    for(const item of vineRampSolids){
      item.box.min.y=item.y-.4
      item.box.max.y=item.y
    }
  }

  return {
    scene,solids,hooks,buttons,mushrooms,updrafts,shelters,
    snail,dewberry,dandy1,windChimes,lanterns,potPhoto,trellisPhoto,
    unlockVineRamp,
    update(t,dt,st){
      // Watering can tilt & magic vine sprout growth!
      if(st.watered){
        canTilt=min(1,canTilt+dt*1.8)
        waterCan.rotation.z=-canTilt*.72
        waterStream.visible=canTilt>.3&&sproutProg<1
        if(sproutProg<1){
          sproutProg=min(1,sproutProg+dt*.95)
          sproutGroup.visible=true
          sproutGroup.scale.setScalar(.05+.95*sproutProg)
          if(sproutProg>.55){
            for(const item of sproutSolids){
              item.box.min.y=item.y-.35
              item.box.max.y=item.y
            }
          }
        }
      }
      const wHook=hooks.find(h=>h.id==='water-hook')
      if(wHook)wHook.active=!st.watered
      dewberry.visible=st.watered&&!st.berryPicked
      if(dewberry.visible){
        dewberry.position.y=3.25+sin(t*3.6)*.16
        dewberry.rotation.y=t*2.0
      }

      // Creek water ripples & dandelion gentle bob
      creekRipples.forEach((r,i)=>{
        const s=.8+((t*.5+i*.3)%1)*.9
        r.scale.setScalar(s)
        r.material.opacity=max(0,.6*(1-((t*.5+i*.3)%1)))
      })
      dandy1.puff.position.y=2.35+sin(t*2.6)*.1
      dandy1.puff.rotation.y=t*.7

      // Updraft wind rings rise smoothly!
      for(const u of updrafts){
        u.ribbons.forEach((r,i)=>{
          const frac=((t*.55+i/u.ribbons.length)%1)
          r.position.y=u.minY+frac*(u.maxY-u.minY)
          r.scale.setScalar(.75+sin(frac*PI)*.42)
          r.material.opacity=sin(frac*PI)*.55
        })
      }

      // Snail eye stalks wiggle
      snail.stalks.forEach((s,i)=>{
        s.rotation.z=(i?1:-1)*(.18+sin(t*2.5+i)*.1)
        s.rotation.x=sin(t*1.8+i)*.12
      })

      // Wind chimes gentle sway + interactive chime wobble!
      windChimes.swing=T.MathUtils.damp(windChimes.swing,0,2.2,dt)
      windChimes.root.rotation.z=sin(t*2.8)*(.04+windChimes.swing*.32)
      windChimes.root.rotation.x=cos(t*2.1)*(.03+windChimes.swing*.2)

      // 3 Copper Balcony Lanterns glow warmly once lit!
      let litCount=0
      for(const ln of lanterns){
        if(ln.lit)litCount++
        ln.coreMat.color.set(ln.lit?0xfff2ba:0x5e708a)
        ln.coreMat.emissive.set(ln.lit?0xffb845:0x1a263b)
        ln.coreMat.emissiveIntensity=ln.lit?1.4+.15*sin(t*5+ln.id):.35
        ln.light.intensity=T.MathUtils.damp(ln.light.intensity,ln.lit?72:0,5,dt)
        ln.halo.material.opacity=ln.lit?.26+.06*sin(t*4+ln.id):0
      }

      const dHook=hooks.find(h=>h.id==='door-latch')
      if(dHook)dHook.active=(litCount>=3&&!st.completed)

      // Home Door slides open & Morning Glory Arch blooms in Dawn Finale!
      if(st.completed&&doorOpenProg<1){
        doorOpenProg=min(1,doorOpenProg+dt*.85)
        doorLeft.position.x=-1.8-doorOpenProg*2.1
        doorRight.position.x=1.8+doorOpenProg*2.1
        archBlossoms.forEach((fl,i)=>{
          fl.scale.setScalar(.2+doorOpenProg*1.15)
          fl.rotation.z=t+i
        })
        rainbowGroup.visible=true
      }

      // Dynamic Sky Color, Lighting & Falling 3D Raindrops!
      const targetSky=st.completed?skyDawn:(st.raining?skyRain:skyClear)
      scene.background.lerp(targetSky,min(1,dt*2.2))
      scene.fog.color.copy(scene.background)
      hemi.intensity=T.MathUtils.damp(hemi.intensity,st.completed?1.75:st.raining?.92:1.4,2.5,dt)
      dawnSun.intensity=T.MathUtils.damp(dawnSun.intensity,st.completed?1.95:st.raining?.65:1.35,2.5,dt)

      rainMat.opacity=T.MathUtils.damp(rainMat.opacity,st.raining&&!st.completed?.62:0,4,dt)
      if(rainMat.opacity>.02){
        const posAttr=rainGeo.attributes.position
        for(let i=0;i<rainCount;i++){
          const rp=rainPos[i]
          rp.y-=26*dt
          rp.x-=3.2*dt
          if(rp.y<0){rp.y=22;rp.x=(Math.random()-.5)*50;rp.z=(Math.random()-.5)*46}
          const idx=i*6
          rainArr[idx]=rp.x;rainArr[idx+1]=rp.y;rainArr[idx+2]=rp.z
          rainArr[idx+3]=rp.x+.24;rainArr[idx+4]=rp.y+1.1;rainArr[idx+5]=rp.z
        }
        posAttr.needsUpdate=true
      }

      // Floating Golden Pollen sparkles!
      pollenMat.opacity=st.raining&&!st.completed?.15:.82
      for(const pm of pollenMeshes){
        pm.m.position.y=pm.baseY+sin(t*1.4+pm.ph)*.65
        pm.m.position.x+=sin(t*.7+pm.ph)*dt*.4
      }

      // Polaroids, Hooks & Buttons animation
      potPhoto.visible=!st.photoPot
      trellisPhoto.visible=!st.photoTrellis
      if(potPhoto.visible)potPhoto.rotation.y=-.45+sin(t*1.5)*.14
      if(trellisPhoto.visible)trellisPhoto.rotation.y=.45+sin(t*1.5)*.14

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
      // Mushroom bounce squash recovery
      for(const m of mushrooms){
        m.capPivot.scale.y=T.MathUtils.damp(m.capPivot.scale.y,1,8,dt)
        m.capPivot.scale.x=T.MathUtils.damp(m.capPivot.scale.x,1,8,dt)
        m.capPivot.scale.z=T.MathUtils.damp(m.capPivot.scale.z,1,8,dt)
      }
    }
  }
}
