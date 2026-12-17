import * as T from 'three'
import {group as G,box as B,ball as O,disc as D,fastBox as FB,fastDisc as FD} from './art.js'
import {makePostcardTexture} from './story-core.js'
import {
  createZoneManager,
  createShadowFollower,
  createInstancedBatch
} from './world-stream.js'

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

function makeButtonToken(parent,x,y,z){
  const root=G(parent,x,y,z)
  const ring=FD(root,new T.MeshStandardMaterial({color:0xd62442,emissive:0x660b1c,emissiveIntensity:.65,roughness:.35}),0,0,0,.46,.14)
  ring.rotation.x=PI/2
  root.add(new T.Mesh(new T.TorusGeometry(.44,.055,8,20),glowMat(0xffe194,.95)))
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

function makeTerracottaPot(parent,x,y,z,rTop=2.4,h=3.2){
  const terra=new T.MeshStandardMaterial({color:0xc96844,roughness:.76})
  const soil=new T.MeshStandardMaterial({color:0x4a3225,roughness:.92})
  const root=G(parent,x,y,z)
  const body=new T.Mesh(new T.CylinderGeometry(rTop,rTop*.72,h,20),terra)
  body.position.y=h/2;body.castShadow=body.receiveShadow=true
  root.add(body)
  const rim=new T.Mesh(new T.CylinderGeometry(rTop*1.08,rTop*1.02,h*.22,20),terra)
  rim.position.y=h-.22;rim.castShadow=rim.receiveShadow=true
  root.add(rim)
  FD(root,soil,0,h-.06,0,rTop*.92,.14)
  return root
}

function makeMushroom(parent,x,y,z,capR=2.2,stemH=2.4,capCol=0xe04a5a){
  const root=G(parent,x,y,z)
  const stem=new T.Mesh(new T.CylinderGeometry(capR*.22,capR*.32,stemH,12),new T.MeshStandardMaterial({color:0xfff2dc,roughness:.75}))
  stem.position.y=stemH/2;stem.castShadow=stem.receiveShadow=true
  root.add(stem)
  const capPivot=G(root,0,stemH,0)
  const capGeo=new T.SphereGeometry(capR,18,10,0,PI*2,0,PI*.52)
  const cap=new T.Mesh(capGeo,new T.MeshStandardMaterial({color:capCol,roughness:.45}))
  cap.scale.set(1,.58,1);cap.castShadow=cap.receiveShadow=true
  capPivot.add(cap)
  FD(capPivot,0xfdecc8,0,.04,0,capR*.92,.12)
  for(let i=0;i<7;i++){
    const a=i*(PI*2/7)+.25
    const r=capR*(i%2===0?.48:.7)
    const sy=capR*.58*cos(r/capR*1.15)
    O(capPivot,0xfffbf0,cos(a)*r,sy+.04,sin(a)*r,capR*.13,capR*.07,capR*.13).castShadow=false
  }
  return {root,capPivot,capR,stemH}
}

function buildSnail(parent,x,y,z){
  const root=G(parent,x,y,z)
  const bodyMat=new T.MeshStandardMaterial({color:0xf4d89a,roughness:.7})
  const shellMat=new T.MeshStandardMaterial({color:0xc97b42,roughness:.45})
  const stripeMat=new T.MeshStandardMaterial({color:0xffe2a4,roughness:.5})
  O(root,bodyMat,0,.48,0,.85,.46,2.1)
  const head=G(root,0,.85,1.6)
  O(head,bodyMat,0,0,0,.62,.52,.65)
  const stalks=[]
  for(const s of [-1,1]){
    const st=G(head,s*.24,.38,.2)
    FD(st,bodyMat,0,.35,0,.07,.7)
    O(st,0x221b22,0,.72,.04,.13)
    O(st,0xffffff,-.03,.76,.12,.04).castShadow=false
    stalks.push(st)
  }
  const shell=G(root,0,1.55,-.35)
  const shMesh=new T.Mesh(new T.CylinderGeometry(1.25,1.25,1.5,20),shellMat)
  shMesh.rotation.z=PI/2;shMesh.castShadow=shMesh.receiveShadow=true
  shell.add(shMesh)
  for(const s of [-1,1]){
    const spiral=new T.Mesh(new T.TorusGeometry(.72,.13,8,20),stripeMat)
    spiral.rotation.y=PI/2;spiral.position.set(s*.76,0,0)
    shell.add(spiral)
  }
  FD(shell,0x79cf78,0,1.22,0,.95,.18)
  return {root,head,stalks,shell}
}

function buildLantern(parent,x,y,z,idx){
  const root=G(parent,x,y,z)
  const copper=new T.MeshStandardMaterial({color:0x8c5b3c,roughness:.42,metalness:.45})
  FD(root,copper,0,1.35,0,.13,2.7)
  const coreMat=new T.MeshStandardMaterial({color:0x5e708a,emissive:0x1a263b,emissiveIntensity:.4,roughness:.25})
  const core=new T.Mesh(new T.CylinderGeometry(.48,.4,1.0,12),coreMat)
  core.position.y=2.75;root.add(core)
  const roof=new T.Mesh(new T.ConeGeometry(.8,.52,12),copper)
  roof.position.y=3.45;root.add(roof)
  const light=new T.PointLight(0xffcf70,0,22,1.35)
  light.position.set(0,2.8,0);root.add(light)
  const halo=O(root,glowMat(0xffe08a,.0),0,2.8,0,1.05)
  halo.castShadow=false
  return {id:idx,root,pos:new T.Vector3(x,y,z),coreMat,light,halo,lit:false}
}

function makeDandelionStem(parent,x,y,z,h=2.2){
  const root=G(parent,x,y,z)
  FD(root,0x5da85c,0,h/2,0,.1,h)
  const puff=G(root,0,h+.55,0)
  O(puff,glowMat(0xfffaf0,.86),0,0,0,.84).castShadow=false
  O(puff,glowMat(0xffe48f,.42),0,0,0,1.16).castShadow=false
  return {root,puff}
}

function buildWindChimes(parent,x,y,z){
  const root=G(parent,x,y,z)
  const copper=new T.MeshStandardMaterial({color:0xd89e52,roughness:.32,metalness:.55})
  FD(root,copper,0,0,0,.95,.14)
  const pipes=[]
  for(let i=0;i<6;i++){
    const a=i*(PI*2/6)
    const len=1.3+(i%3)*.42
    const p=FD(root,copper,cos(a)*.58,-len/2-.15,sin(a)*.58,.08,len)
    pipes.push(p)
  }
  const clapper=O(root,0xe84b62,0,-2.0,0,.24)
  return {root,pipes,clapper,swing:0}
}

// =========================================================================
// CHAPTER 5 GRAND REBUILD: 254m SPIRALING BEIJING DAWN BALCONY CANYON!
// Z: +36 (Terracotta Valley) -> -218 (20.5m High Glowing Home Balcony Door!)
// =========================================================================
export function buildGardenWorld(){
  const scene=new T.Scene()
  const skyClear=new T.Color(0x253466)
  const skyRain=new T.Color(0x14203b)
  const skyDawn=new T.Color(0x6e548a)
  scene.background=skyClear.clone()
  // Crisp Linear Fog showing 250m of fairy-lit balcony forest + rose-gold Beijing horizon!
  scene.fog=new T.Fog(0x253466,125,640)

  const stream=createZoneManager(scene)
  const allSolids=[]
  const hooks=[]
  const buttons=[]
  const mushrooms=[]
  const updrafts=[]
  const shelters=[]

  const makeBox=(x,z,w,d,h,low=0,tag='')=>{
    const b=new T.Box3(new T.Vector3(x-w/2,low,z-d/2),new T.Vector3(x+w/2,h,z+d/2))
    b.tag=tag
    allSolids.push(b)
    return b
  }

  // ===== Lighting + Dynamic Scrolling Shadow Follower =====
  const hemi=new T.HemisphereLight(0xcce0ff,0x70564d,1.42)
  scene.add(hemi)
  const dawnSun=new T.DirectionalLight(0xffcfa6,1.45)
  scene.add(dawnSun,dawnSun.target)
  const shadowFollower=createShadowFollower(dawnSun,{
    offset:new T.Vector3(24,42,22),
    halfSize:32,
    mapSize:2048,
    near:4,
    far:135
  })

  const homeWindowGlow=new T.PointLight(0xffcb78,150,48,1.25)
  homeWindowGlow.position.set(0,24.5,-208.0)
  scene.add(homeWindowGlow)

  // =========================================================================
  // PERMANENT VISTA LAYER: 650m BEIJING 4:30 AM PRE-DAWN SKYLINE + PERGOLA ARCADES!
  // =========================================================================
  const vista=G(scene)

  // Vast Rose-Gold Beijing Pre-Dawn Sky Cylinder surrounding the high-rise balcony!
  const horizonTex=paintRect(512,256,c=>{
    const g=c.createLinearGradient(0,0,0,256)
    g.addColorStop(0,'rgba(20,30,68,0)')
    g.addColorStop(.52,'rgba(116,84,142,0.52)')
    g.addColorStop(.82,'rgba(244,158,122,0.88)')
    g.addColorStop(1,'rgba(255,218,152,0.96)')
    c.fillStyle=g;c.fillRect(0,0,512,256)
    c.fillStyle='#fffbe8'
    for(let i=0;i<50;i++)c.fillRect((i*73)%500,(i*37)%115,2.5,2.5)
  })
  const horizonCyl=new T.Mesh(
    new T.CylinderGeometry(340,340,185,48,1,true),
    new T.MeshBasicMaterial({map:horizonTex,side:T.BackSide,transparent:true,depthWrite:false,fog:false})
  )
  horizonCyl.position.set(0,72,-90)
  vista.add(horizonCyl)

  // Instanced 64 Distant Beijing Apartment Towers glowing with warm early-bird morning windows!
  const bldgItems=[],winItems=[]
  for(let i=0;i<64;i++){
    const ang=(i/64)*PI*2
    const dist=155+(i%4)*32
    const bx=cos(ang)*dist
    const bz=-90+sin(ang)*dist*1.15
    if(abs(bx)<55&&bz<-215&&bz>-270)continue // keep apartment north facade clear
    const bw=16+(i%3)*6
    const bh=48+((i*19)%65)
    bldgItems.push({x:bx,y:bh/2-30,z:bz,sx:bw,sy:bh,sz:bw,color:i%2?0x1b2647:0x222c52})
    for(let wy=-6;wy<bh-36;wy+=9.5){
      if((i+Math.floor(wy))%2===0){
        winItems.push({x:bx,y:wy,z:bz,sx:bw*1.02,sy:1.6,sz:bw*1.02,color:wy%19<8?0xffdc90:0xaee6ff})
      }
    }
  }
  vista.add(createInstancedBatch(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0xffffff,roughness:.88}),bldgItems))
  vista.add(createInstancedBatch(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xffffff}),winItems))

  // Continuous 260m Wooden Balcony Terrace Deck (62 wide x 260 long!)
  const deckTex=paintRect(512,512,c=>{
    c.fillStyle='#6f523d';c.fillRect(0,0,512,512)
    for(let y=0;y<512;y+=64){
      c.fillStyle=y%128===0?'#7b5c45':'#684d39'
      c.fillRect(0,y,512,60)
      c.fillStyle='#4a3425';c.fillRect(0,y+60,512,4)
    }
    c.fillStyle='rgba(104,178,96,0.22)'
    for(let i=0;i<24;i++)c.fillRect((i*97)%490,(i*64)%512,42,6)
  })
  deckTex.wrapS=deckTex.wrapT=T.RepeatWrapping;deckTex.repeat.set(6,26)
  FB(vista,new T.MeshStandardMaterial({map:deckTex,roughness:.82}),0,-.25,-90,62,.5,260)

  // Instanced Wrought-Iron High-Rise Balcony Railings + 16 Wooden Garden Pergola Trellis Arches & Fairy Lights!
  const railPostItems=[],pergolaItems=[],fairyBulbItems=[]
  for(let rz=36;rz>=-214;rz-=4.5){
    railPostItems.push({x:-30.5,y:1.6,z:rz,sx:.2,sy:3.2,sz:.2})
    railPostItems.push({x:30.5,y:1.6,z:rz,sx:.2,sy:3.2,sz:.2})
  }
  for(let rx=-28;rx<=28;rx+=4.5){
    railPostItems.push({x:rx,y:1.6,z:37.5,sx:.2,sy:3.2,sz:.2})
  }
  const railMat=new T.MeshStandardMaterial({color:0x32425c,roughness:.45,metalness:.5})
  vista.add(createInstancedBatch(new T.BoxGeometry(1,1,1),railMat,railPostItems))
  FB(vista,railMat,-30.5,3.2,-89,.3,.28,254)
  FB(vista,railMat,30.5,3.2,-89,.3,.28,254)
  FB(vista,railMat,0,3.2,37.5,61.2,.28,.3)

  // 16 Towering Timber Balcony Pergola Arches marching 240m North toward the glowing Home Door!
  for(let i=0;i<16;i++){
    const pz=28-i*15.5
    const h=15.5+(i/15)*13.5 // Rises progressively from 15.5m -> 29m along the ascending canyon!
    pergolaItems.push({x:-29.5,y:h/2,z:pz,sx:.85,sy:h,sz:.85})
    pergolaItems.push({x:29.5,y:h/2,z:pz,sx:.85,sy:h,sz:.85})
    pergolaItems.push({x:0,y:h,z:pz,sx:60.5,sy:.8,sz:.85})
    // Hanging warm golden fairy-light bulbs draped across every pergola arch!
    for(let b=0;b<11;b++){
      const frac=(b+1)/12
      const bx=-28+frac*56
      const sag=sin(frac*PI)*2.4
      fairyBulbItems.push({x:bx,y:h-.5-sag,z:pz,sx:.32,sy:.32,sz:.32,color:b%2===0?0xffe594:0xffb878})
    }
  }
  vista.add(createInstancedBatch(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0x66442e,roughness:.8}),pergolaItems))
  vista.add(createInstancedBatch(new T.SphereGeometry(1,6,6),new T.MeshBasicMaterial({color:0xffffff}),fairyBulbItems))

  // ===== GRAND NORTH APARTMENT FACADE & 20.5m HIGH WARM HOME SLIDING DOOR (Permanent Weenie Landmark!) =====
  const wallMat=new T.MeshStandardMaterial({color:0xdcc9b6,roughness:.85})
  FB(vista,wallMat,0,18,-216.5,66,40,1.6)
  const homeDoorGroup=G(vista,0,20.55,-215.2)
  B(homeDoorGroup,0x5a3d2b,0,3.2,0,10.2,6.6,.65,.12)
  const doorWarmGlow=new T.Mesh(
    new T.PlaneGeometry(9.0,5.6),
    new T.MeshBasicMaterial({color:0xffe4a8,fog:false})
  )
  doorWarmGlow.position.set(0,3.2,.36);homeDoorGroup.add(doorWarmGlow)
  const doorLeft=FB(homeDoorGroup,new T.MeshStandardMaterial({color:0x9bd6ff,transparent:true,opacity:.32,roughness:.1}),-2.25,3.2,.44,4.5,5.6,.14)
  const doorRight=FB(homeDoorGroup,new T.MeshStandardMaterial({color:0x9bd6ff,transparent:true,opacity:.32,roughness:.1}),2.25,3.2,.44,4.5,5.6,.14)
  const homeSignTex=paintRect(512,128,c=>{
    c.fillStyle='#3b241c';c.fillRect(0,0,512,128)
    c.strokeStyle='#ffd986';c.lineWidth=8;c.strokeRect(6,6,500,116)
    c.fillStyle='#ffe8a8';c.font='bold 34px sans-serif';c.textAlign='center'
    c.fillText('🏠 萌萌的家 · 阳台推拉门',256,78)
  })
  const homeSign=new T.Mesh(new T.PlaneGeometry(9.6,2.2),new T.MeshBasicMaterial({map:homeSignTex,fog:false}))
  homeSign.position.set(0,7.8,.4);homeDoorGroup.add(homeSign)

  // Colossal 120m Dawn Rainbow Arc spanning across the Beijing sky at Chapter 5 Finale!
  const rainbowGroup=G(vista,0,18,-238)
  const rbCols=[0xff6b82,0xffb35c,0xffe870,0x70e898,0x6bd4ff,0xb28cff]
  rbCols.forEach((col,i)=>{
    const arc=new T.Mesh(new T.TorusGeometry(62-i*2.1,1.0,8,56,PI),glowMat(col,.74))
    rainbowGroup.add(arc)
  })
  rainbowGroup.visible=false

  // Helper: Sunflowers, bushes, updrafts, hooks per zone
  const leafMat=new T.MeshStandardMaterial({color:0x4aa854,roughness:.75})
  function makeSunflower(parent,x,y,z,h=5.6,rotY=0){
    const sf=G(parent,x,y,z);sf.rotation.y=rotY
    FD(sf,0x499e4e,0,h/2,0,.2,h)
    O(sf,0x5bc261,.7,h*.45,0,.75,.14,.44).castShadow=false
    O(sf,0x5bc261,-.7,h*.62,0,.75,.14,.44).castShadow=false
    const head=G(sf,0,h,.2);head.rotation.x=.22
    FD(head,0x5c361e,0,0,0,1.05,.3).rotation.x=PI/2
    for(let i=0;i<10;i++){
      const a=(i/10)*PI*2
      O(head,0xffd23f,cos(a)*1.2,sin(a)*1.2,-.05,.46,.26,.12).rotation.z=a
    }
  }
  function makeBush(parent,x,y,z,i=0){
    const bush=G(parent,x,y,z)
    O(bush,leafMat,0,.65,0,1.4,.95,1.3).castShadow=false
    O(bush,0x5ec266,.8,.52,.35,.95,.7,.9).castShadow=false
    const fCol=[0xff86a2,0xffe066,0xc299ff,0xffaa66][i%4]
    for(let k=0;k<3;k++)O(bush,fCol,(k-1)*.62,1.25+(k%2)*.2,k%2===0?.3:-.25,.3,.22,.3).castShadow=false
  }
  function addUpdraft(parent,x,z,minY,maxY,r=4.2){
    const ribbons=[]
    for(let i=0;i<5;i++){
      const ring=new T.Mesh(new T.TorusGeometry(r*(.52+.11*i),.09,6,24),glowMat(0xd6fbff,.56))
      ring.rotation.x=PI/2
      ring.position.set(x,minY+i*2.4,z)
      parent.add(ring)
      ribbons.push(ring)
    }
    updrafts.push({x,z,minY,maxY,r,ribbons})
  }
  function addZoneHook(parent,zoneHooks,id,x,y,z,kind,label,radius=13.5){
    const node=G(parent,x,y,z)
    O(node,glowMat(0x9cf0ff),0,0,0,.32).castShadow=false
    const ring=new T.Mesh(new T.TorusGeometry(.62,.09,8,24),glowMat(0xfff1a8,.95))
    node.add(ring)
    const hk={id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius}
    zoneHooks.push(hk)
    hooks.push(hk)
    return hk
  }

  // =========================================================================
  // ZONE 1: TERRACOTTA POT VALLEY & 30m SPARKLING DEW CREEK (Z: +36 -> -26)
  // =========================================================================
  const z1Group=G(scene)
  const z1Solids=[],z1Hooks=[]
  const z1Solid=(x,z,w,d,h,low=0,tag='')=>{const b=makeBox(x,z,w,d,h,low,tag);z1Solids.push(b);return b}

  // Wide 30m Sparkling Mossy Dew Creek (z ∈ [-18, +12])!
  const creekMat=new T.MeshStandardMaterial({color:0x3ca4cc,emissive:0x103c5c,emissiveIntensity:.38,roughness:.14,metalness:.2})
  FB(z1Group,creekMat,0,.08,-3.0,60,.16,30.0)
  // Lush lily pads & glowing ripples dotting the 30m brook!
  for(const [lx,lz,lr] of [[-12,4,1.9],[9,1,2.2],[-8,-6,2.1],[14,-9,1.8],[-16,-13,2.0],[6,-14,1.7]]){
    FD(z1Group,0x49b864,lx,.18,lz,lr,.08)
    O(z1Group,0xff9eb8,lx+.4,.34,lz,.28,.22,.28).castShadow=false
  }
  const creekRipples=[...Array(10)].map((_,i)=>{
    const r=new T.Mesh(new T.RingGeometry(.5,.72,18),glowMat(0xc4f6ff,.5))
    r.rotation.x=-PI/2;r.position.set(-20+(i%5)*10,.18,7-(i>=5?16:0))
    z1Group.add(r);return r
  })

  // West Terracotta Pot + Tilting Watering Can + Seed Pot + Sprouting Giant Vine!
  makeTerracottaPot(z1Group,-17.5,0,22.0,2.7,2.6)
  z1Solid(-17.5,22.0,5.2,5.2,2.65,0,'potW')
  makeSunflower(z1Group,-17.5,2.65,22.0,5.2,.5)
  makeSunflower(z1Group,22.5,0,25.0,6.2,-.4)

  const waterCan=G(z1Group,-12.5,3.4,18.5)
  FD(waterCan,0x49b89c,0,0,0,1.0,1.7)
  const spout=FD(waterCan,0x49b89c,1.2,.25,0,.2,1.6)
  spout.rotation.z=-1.05
  const waterStream=FD(z1Group,glowMat(0x7af0ff,.78),-10.5,2.1,18.5,.24,3.8)
  waterStream.visible=false
  makeTerracottaPot(z1Group,-10.2,0,18.5,2.0,1.8)
  z1Solid(-10.2,18.5,3.8,3.8,1.85,0,'seedPot')
  const waterHook=addZoneHook(z1Group,z1Hooks,'water-hook',-12.5,4.5,18.5,'pull','萌萌白帽绳拉倾洒水壶，浇出晨露巨藤！',12.5)

  // Sprouting Giant Magic Vine Stepping Leaves -> Glowing Morning Dewberry!
  const sproutGroup=G(z1Group,-10.2,1.6,18.5)
  const sproutSolids=[]
  const vineSteps=[
    [-7.4,2.1,16.6],
    [-4.8,2.6,15.0],
    [-2.4,2.2,13.8]
  ]
  vineSteps.forEach(([vx,vy,vz])=>{
    const leaf=FD(sproutGroup,0x5ad474,vx+10.2,vy-1.6,vz-18.5,1.65,.28)
    const sb=z1Solid(vx,vz,3.2,3.2,vy+.14,vy-.3,'vineLeaf')
    sb.min.y=999;sb.max.y=999
    sproutSolids.push({box:sb,y:vy+.14})
  })
  sproutGroup.scale.setScalar(.01)
  sproutGroup.visible=false

  const dewberry=G(z1Group,-4.8,3.25,15.0)
  O(dewberry,new T.MeshStandardMaterial({color:0xff7b9c,emissive:0xc92852,emissiveIntensity:.75,roughness:.25}),0,0,0,.46)
  O(dewberry,glowMat(0xffe694,.42),0,0,0,.74).castShadow=false
  FD(dewberry,0x64d678,0,.48,0,.13,.24)
  dewberry.visible=false

  // Snail Pier Sign & Giant Garden Snail「慢吞吞快递」(cruises 34m across the brook: Z=+13 -> Z=-21!)
  const snailSignTex=paintRect(256,128,c=>{
    c.fillStyle='#2a3b2c';c.fillRect(0,0,256,128)
    c.strokeStyle='#a8f09c';c.lineWidth=8;c.strokeRect(6,6,244,116)
    c.fillStyle='#ffe896';c.font='bold 32px sans-serif';c.textAlign='center'
    c.fillText('🐌 蜗牛快递渡口',128,54)
    c.fillStyle='#e2ffe4';c.font='bold 22px sans-serif'
    c.fillText('浇水摘莓 · 按 E 乘船',128,98)
  })
  FD(z1Group,0x6e4a30,-4.6,.9,14.2,.13,1.8)
  const snailSign=new T.Mesh(new T.PlaneGeometry(2.6,1.3),new T.MeshBasicMaterial({map:snailSignTex}))
  snailSign.position.set(-4.6,2.1,14.25);z1Group.add(snailSign)

  const snail=buildSnail(scene,-1.0,.1,13.0) // Root scene so Snail smoothly crosses Zone 1 -> Zone 2!
  snail.root.rotation.y=PI*.66

  // West Hollow Terracotta Drainage Tunnel (-23.5, 0, 17.5) -> Mengmeng Plush Ball Button #0!
  B(z1Group,0xc96844,-23.5,1.8,17.5,4.8,1.3,6.0,.16)
  z1Solid(-23.5,17.5,4.8,6.0,2.45,1.15,'potTunnel')
  for(const sx of [-25.6,-21.4]){
    FB(z1Group,0xa64f32,sx,.58,17.5,.45,1.16,5.8)
    z1Solid(sx,17.5,.45,5.8,1.16)
  }

  // East Corner Polaroid #1 (snail-express)
  const potPhoto=makePolaroid3D(z1Group,22.0,1.45,21.0,makePostcardTexture('snail-express'),-.45)

  for(const [bx,bz,i] of [[-22,28,0],[12,28,1],[24,14,2],[-24,6,3]])makeBush(z1Group,bx,0,bz,i)

  // =========================================================================
  // ZONE 2: MUSHROOM BOUNCE FOREST & 60m DANDELION WIND CANYON (Z: -26 -> -116)
  // =========================================================================
  const z2Group=G(scene)
  const z2Solids=[],z2Hooks=[]
  const z2Solid=(x,z,w,d,h,low=0,tag='')=>{const b=makeBox(x,z,w,d,h,low,tag);z2Solids.push(b);return b}

  // Sunlit North Bank Meadow Terrace (z: -19 -> -41, y = 0.72)
  B(z2Group,0x5c9e56,0,.36,-30.0,32,.72,22.0,.22)
  z2Solid(0,-30.0,32,22.0,.74,0,'midTerrace')
  // Meadow Center Giant Rain-Shelter Mushroom #1!
  makeMushroom(z2Group,0,.74,-30.0,3.6,3.8,0x49b89c)
  shelters.push({x:0,y:.74,z:-30.0,r:4.0,topY:5.2})

  // --- WEST ROUTE: Bouncy Mushroom Canyon -> West High Mushroom Canopy (y = 9.2, z: -78 -> -104) ---
  const mushW1=makeMushroom(z2Group,-12.5,0,-48.0,2.1,2.0,0xe85872)
  mushrooms.push({pos:new T.Vector3(-12.5,0,-48.0),capR:2.1,topY:2.9,capPivot:mushW1.capPivot,bounce:19.5})
  z2Solid(-12.5,-48.0,4.0,4.0,2.9,1.7,'mushroom')

  const mushW2=makeMushroom(z2Group,-16.5,0,-64.0,2.2,4.3,0xff6b82)
  mushrooms.push({pos:new T.Vector3(-16.5,0,-64.0),capR:2.2,topY:5.2,capPivot:mushW2.capPivot,bounce:21.0})
  z2Solid(-16.5,-64.0,4.2,4.2,5.2,3.8,'mushroom')

  // Mengmeng Grapple Hook straight onto West Mushroom Canopy!
  addZoneHook(z2Group,z2Hooks,'west-swing',-16.5,11.0,-75.0,'swing','萌萌白帽绳荡上西侧 9 米蘑菇林冠！',16.5)

  B(z2Group,0x8c5e3c,-17.5,4.6,-91.0,12.5,9.2,26.0,.24)
  FB(z2Group,0x5da85c,-17.5,9.24,-91.0,12.0,.18,25.4)
  z2Solid(-17.5,-91.0,12.5,26.0,9.34,0,'westCanopy')
  makeSunflower(z2Group,-22.0,9.34,-82.0,5.2,.4)

  // Shelter Mushroom #2 on West Canopy + Lantern #1 + Hollow Bamboo Pipe (Button #3)!
  makeMushroom(z2Group,-17.5,9.34,-84.0,3.5,3.7,0xe85a6f)
  shelters.push({x:-17.5,y:9.34,z:-84.0,r:3.9,topY:13.8})
  B(z2Group,0x489c54,-21.5,11.0,-96.0,3.8,1.1,6.5,.18)
  z2Solid(-21.5,-96.0,3.8,6.5,11.55,10.48,'bambooPipe')

  // --- EAST ROUTE: Giant Pot + Dandelion Launch + 60m Updraft Wind Canyon -> East Trellis (y = 11.2, z: -96 -> -114)! ---
  const mushE1=makeMushroom(z2Group,12.5,0,-39.5,1.8,1.45,0xe84a62)
  mushrooms.push({pos:new T.Vector3(12.5,0,-39.5),capR:1.8,topY:2.25,capPivot:mushE1.capPivot,bounce:18.5})
  z2Solid(12.5,-39.5,3.4,3.4,2.25,1.2,'mushroom')

  makeTerracottaPot(z2Group,16.5,0,-46.0,3.2,3.4)
  z2Solid(16.5,-46.0,6.2,6.2,3.45,0,'potEast1')
  const dandy1=makeDandelionStem(z2Group,16.5,3.45,-46.0,1.9)

  // 4 Sweeping Dawn-Breeze Updraft Columns across the 60m Wind Canyon!
  addUpdraft(z2Group,19.0,-58.0,1.0,14.5,4.2)  // Updraft 1 (Button #2!)
  addUpdraft(z2Group,15.0,-76.0,3.0,16.5,4.4)  // Updraft 2 (mid canyon soar!)
  addUpdraft(z2Group,17.5,-92.0,5.0,17.8,4.4)  // Updraft 3 (Button #4 -> East Trellis!)
  addUpdraft(z2Group,-2.0,-82.0,2.0,15.5,4.2)  // Center Cross-Canyon Updraft (connects West <-> East!)

  // East High Wind-Chime Trellis Deck (16.5, y=11.2, z: -96 -> -114)
  B(z2Group,0x8c5e3c,16.5,5.6,-105.0,12.0,11.2,18.0,.24)
  FB(z2Group,0x67b562,16.5,11.24,-105.0,11.4,.18,17.4)
  z2Solid(16.5,-105.0,12.0,18.0,11.34,0,'eastTrellis')
  for(const lx of [11.5,21.5])FB(z2Group,0x734a2d,lx,14.5,-111.0,.45,6.6,.45)
  FB(z2Group,0x734a2d,16.5,17.6,-111.0,10.6,.45,.45)
  const windChimes=buildWindChimes(z2Group,16.5,17.4,-110.5)
  makeMushroom(z2Group,14.8,11.34,-100.0,3.3,3.6,0xf28d4b)
  shelters.push({x:14.8,y:11.34,z:-100.0,r:3.7,topY:15.8})

  // Drop-Down Vine Bridge Ramp from East Trellis (y=11.34, z=-96.5) down to Garden Floor (z=-71)!
  const vineRampGroup=G(z2Group)
  const vineRampSolids=[]
  for(let i=0;i<11;i++){
    const sy=1.03*(i+1)
    const sz=-71.0-i*2.55
    FB(vineRampGroup,0x58c96b,12.5,sy-.2,sz,4.2,.4,2.65)
    const sb=z2Solid(12.5,sz,4.2,2.65,sy,sy-.45,'vineRamp')
    sb.min.y=999;sb.max.y=999
    vineRampSolids.push({box:sb,y:sy})
  }
  vineRampGroup.visible=false

  // =========================================================================
  // ZONE 3: SUSPENDED SKY-PERGOLA OVERLOOK & GRAND ASCENT (Z: -110 -> -180, Y: 9.3 -> 20.5!)
  // =========================================================================
  const z3Group=G(scene)
  const z3Solids=[],z3Hooks=[]
  const z3Solid=(x,z,w,d,h,low=0,tag='')=>{const b=makeBox(x,z,w,d,h,low,tag);z3Solids.push(b);return b}

  // West Canopy -> Sky-Pergola Bouncy Mushroom Bridge (flush with westCanopy z=-104 -> z=-114.5!)
  B(z3Group,0x7d583d,-12.0,4.6,-109.0,6.2,9.2,11.2,.16)
  z3Solid(-12.0,-109.0,6.2,11.2,9.34,0,'westBridge')
  const mushW3=makeMushroom(z3Group,-11.5,9.34,-112.0,1.9,1.2,0xff758f)
  mushrooms.push({pos:new T.Vector3(-11.5,9.34,-112.0),capR:1.9,topY:11.35,capPivot:mushW3.capPivot,bounce:20.0})
  z3Solid(-11.5,-112.0,3.6,3.6,11.35,10.1,'mushroom')

  // East Trellis -> Sky-Pergola Smooth Leaf Steps (flush overlap from z=-114 -> z=-116!)
  for(let i=0;i<3;i++){
    const sy=11.34+(i+1)*.64
    const sx=10.8-i*1.65
    B(z3Group,0x6bd475,sx,sy-.2,-115.0,2.3,.4,5.4,.1)
    z3Solid(sx,-115.0,2.3,5.4,sy,sy-.45,'vineStep')
  }

  // SUSPENDED 13.2m SKY-PERGOLA OVERLOOK DECK (0, y=13.2, z: -116 -> -144, 16m wide x 28m long!)
  B(z3Group,0x7d583d,0,12.7,-130.0,16.4,1.0,28.0,.2)
  FB(z3Group,0x64b860,0,13.24,-130.0,15.6,.16,27.2)
  z3Solid(0,-130.0,16.4,28.0,13.34,12.1,'skyPergola')
  // Four sleek timber stilts supporting Sky-Pergola
  for(const sx of [-7.2,7.2])for(const sz of [-118,-142]){
    FB(z3Group,0x593c28,sx,6.3,sz,1.1,12.6,1.1)
  }
  // Center Giant Rain-Shelter Mushroom #4 on Sky-Pergola!
  makeMushroom(z3Group,0,13.34,-130.0,3.6,3.8,0x49b89c)
  shelters.push({x:0,y:13.34,z:-130.0,r:4.0,topY:17.8})

  // Scenic Lookback Sign on Sky-Pergola!
  const lookSignTex=paintRect(512,128,c=>{
    c.fillStyle='#24382c';c.fillRect(0,0,512,128)
    c.strokeStyle='#ffe194';c.lineWidth=8;c.strokeRect(6,6,500,116)
    c.fillStyle='#ffe8a3';c.font='bold 32px sans-serif';c.textAlign='center'
    c.fillText('🔭 空中藤蔓观景台 · 回头看看！',256,54)
    c.fillStyle='#b8ffd0';c.font='bold 22px sans-serif'
    c.fillText('160 米清晨阳台微型森林与北京高楼尽在脚下！',256,96)
  })
  const lookSign=new T.Mesh(new T.PlaneGeometry(7.2,1.8),new T.MeshBasicMaterial({map:lookSignTex,side:T.DoubleSide}))
  lookSign.position.set(6.4,15.0,-130.0);lookSign.rotation.y=-PI/2.5
  z3Group.add(lookSign)

  // GRAND DUAL-OPTION ASCENT (Sky-Pergola y=13.34, z=-144 -> Top Home Balcony y=20.66, z=-179):
  // 1) Center-East Lush Sun-Vine Spiral Steps (10 wide flush steps, 0.73m rise each!)
  for(let i=0;i<10;i++){
    const sy=13.34+(i+1)*.73
    const sz=-145.7-i*3.55
    const sx=sin(i*.42)*2.2
    B(z3Group,0x67d475,sx,sy-.22,sz,7.0,.44,3.95,.12)
    z3Solid(sx,sz,7.0,3.95,sy,sy-.48,'vineStep')
  }
  // 2) West High-Altitude Updrafts for Bubu Dandelion Express Soar + Mengmeng Grapple Hook!
  addUpdraft(z3Group,-13.0,-154.0,11.0,25.0,4.2)
  addUpdraft(z3Group,-8.0,-168.0,14.0,26.0,4.2)
  addZoneHook(z3Group,z3Hooks,'sky-swing',-6.0,22.2,-162.0,'swing','萌萌白帽绳直荡 20 米顶层家门阳台！',18.5)

  // =========================================================================
  // ZONE 4: 20.5m HIGH HOME BALCONY TERRACE & DAWN RAINBOW FINALE (Z: -178 -> -216)
  // =========================================================================
  const z4Group=G(scene)
  const z4Solids=[],z4Hooks=[]
  const z4Solid=(x,z,w,d,h,low=0,tag='')=>{const b=makeBox(x,z,w,d,h,low,tag);z4Solids.push(b);return b}

  // Monumental 20.5m High Home Balcony Terrace (32m wide x 36m deep!)
  B(z4Group,0x7d583d,0,10.25,-197.0,32.0,20.5,36.0,.28)
  FB(z4Group,0x67b562,0,20.56,-197.0,31.2,.2,35.2)
  z4Solid(0,-197.0,32.0,36.0,20.66,0,'topBalcony')

  // Twin Cozy Giant Rain-Shelter Mushrooms flanking Home Door!
  makeMushroom(z4Group,-7.5,20.66,-192.0,3.4,3.6,0xe85a6f)
  shelters.push({x:-7.5,y:20.66,z:-192.0,r:3.8,topY:25.0})
  makeMushroom(z4Group,7.5,20.66,-192.0,3.4,3.6,0xf28d4b)
  shelters.push({x:7.5,y:20.66,z:-192.0,r:3.8,topY:25.0})

  makeBush(z4Group,-12.5,20.66,-186.0,0)
  makeBush(z4Group,12.5,20.66,-186.0,1)
  makeSunflower(z4Group,-13.0,20.66,-208.0,5.2,.3)
  makeSunflower(z4Group,13.0,20.66,-208.0,5.2,-.3)

  // Blooming Golden Morning Glory Arch right outside Home Sliding Door!
  const archGroup=G(z4Group,0,20.66,-212.2)
  const flowerArch=new T.Mesh(new T.TorusGeometry(5.6,.34,10,36,PI),new T.MeshStandardMaterial({color:0x4bb35e,roughness:.7}))
  archGroup.add(flowerArch)
  const archBlossoms=[]
  for(let i=0;i<11;i++){
    const a=(i/10)*PI
    const fl=O(archGroup,0xffd764,cos(a)*5.6,sin(a)*5.6,.2,.58,.58,.24)
    fl.scale.setScalar(.2)
    archBlossoms.push(fl)
  }

  // Finale Hook on Home Sliding Door Latch (activates when all 3 Lanterns lit!)
  const doorLatchHook=addZoneHook(z4Group,z4Hooks,'door-latch',0,24.8,-212.5,'finale','萌萌白帽绳拉开阳台门锁，迎接清晨回家！',14.5)
  doorLatchHook.active=false

  // Polaroid #2 in Top Home Balcony Right Flowerbox!
  const trellisPhoto=makePolaroid3D(z4Group,10.5,21.6,-206.5,makePostcardTexture('balcony-rainbow'),.45)

  // ===== 3 WARM COPPER BALCONY LANTERNS SPREAD ACROSS THE 250m CLIMB! =====
  const lanterns=[
    buildLantern(z2Group,-14.5,9.34,-94.0,0),   // Lantern 1: West 9m Mushroom Canopy
    buildLantern(z2Group,18.5,11.34,-108.0,1),  // Lantern 2: East 11m Wind-Chime Trellis
    buildLantern(z4Group,0,20.66,-190.0,2)      // Lantern 3: Top 20.5m Home Balcony Ledge!
  ]

  // ===== 6 HIDDEN RED-RIBBON BUTTONS =====
  const btnSpecs=[
    {id:0,x:-23.5,y:.62,  z:17.5,  label:'第一区陶土排水暗道里的纽扣（萌萌缩球！）'},
    {id:1,x:-17.5,y:3.55, z:22.0,  label:'第一区西侧大花盆泥土上的红丝带纽扣'},
    {id:2,x:19.0, y:9.8,  z:-58.0, label:'第二区东侧蒲公英第一风柱中的空中纽扣（布布滑翔！）'},
    {id:3,x:-21.5,y:9.9,  z:-96.0, label:'第二区西高台空心竹管里的纽扣（萌萌缩球！）'},
    {id:4,x:17.5, y:14.2, z:-92.0, label:'第二区东花架高空风柱里的纽扣（布布滑翔！）'},
    {id:5,x:-10.5,y:21.55,z:-206.5,label:'第四区 20 米顶层家门花槽里的红丝带纽扣'}
  ]
  for(const sp of btnSpecs){
    const mesh=makeButtonToken(scene,sp.x,sp.y,sp.z)
    buttons.push({...sp,baseY:sp.y,mesh,collected:false})
  }

  // ===== REGISTER 4 LUSH TERRACED ZONES WITH STREAMING MANAGER =====
  stream.register({
    id:'valley',label:'第一区 · 陶土花盆谷与 30m 露珠溪',
    zMin:-21,zMax:40,group:z1Group,solids:z1Solids,hooks:z1Hooks
  })
  stream.register({
    id:'canyon',label:'第二区 · 蘑菇林冠与蒲公英风谷',
    zMin:-116,zMax:-19,group:z2Group,solids:z2Solids,hooks:z2Hooks
  })
  stream.register({
    id:'pergola',label:'第三区 · 空中藤蔓观景长廊',
    zMin:-180,zMax:-108,group:z3Group,solids:z3Solids,hooks:z3Hooks
  })
  stream.register({
    id:'summit',label:'第四区 · 20 米高空家门阳台',
    zMin:-220,zMax:-174,group:z4Group,solids:z4Solids,hooks:z4Hooks,alwaysVisible:true
  })

  // ===== TRUE WORLD-ANCHORED 3D RAIN SHOWER & GOLDEN DAWN POLLEN (Fixed World Y + XZ Modular Wrap — ZERO jumping with bear!) =====
  const wrapCoord=(v,center,span)=>v-Math.round((v-center)/span)*span

  const rainCount=380
  const rainGeo=new T.BufferGeometry()
  const rainArr=new Float32Array(rainCount*6)
  const rainPts=[]
  for(let i=0;i<rainCount;i++){
    rainPts.push({wx:(Math.random()-.5)*56,wy:Math.random()*30,wz:(Math.random()-.5)*56})
  }
  rainGeo.setAttribute('position',new T.BufferAttribute(rainArr,3))
  const rainMat=new T.LineBasicMaterial({color:0xb5ecff,transparent:true,opacity:0})
  const rainLines=new T.LineSegments(rainGeo,rainMat)
  rainLines.frustumCulled=false
  scene.add(rainLines)

  const pollenCount=100
  const pollenMeshes=[]
  const pollenGeo=new T.SphereGeometry(.11,6,6)
  const pollenMat=glowMat(0xffe896,.85)
  for(let i=0;i<pollenCount;i++){
    const m=new T.Mesh(pollenGeo,pollenMat)
    scene.add(m)
    pollenMeshes.push({
      m,
      wx:(Math.random()-.5)*56,
      wy:1.2+Math.random()*25.0,
      wz:(Math.random()-.5)*56,
      ph:Math.random()*PI*2
    })
  }

  let sproutProg=0,canTilt=0,doorOpenProg=0

  function unlockVineRamp(){
    vineRampGroup.visible=true
    for(const item of vineRampSolids){
      item.box.min.y=item.y-.45
      item.box.max.y=item.y
    }
  }

  return {
    scene,stream,shadowFollower,
    solids:allSolids,hooks,buttons,mushrooms,updrafts,shelters,
    snail,dewberry,dandy1,windChimes,lanterns,potPhoto,trellisPhoto,
    unlockVineRamp,
    update(t,dt,st,focusPos){
      const focus=focusPos||new T.Vector3(0,0,26)
      stream.updateFocus(focus,t,dt,st,{wideView:true})
      shadowFollower.update(focus,dt)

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
      waterHook.active=!st.watered
      dewberry.visible=st.watered&&!st.berryPicked
      if(dewberry.visible){
        dewberry.position.y=3.25+sin(t*3.6)*.16
        dewberry.rotation.y=t*2.0
      }

      creekRipples.forEach((r,i)=>{
        const s=.8+((t*.5+i*.23)%1)*1.1
        r.scale.setScalar(s)
        r.material.opacity=max(0,.58*(1-((t*.5+i*.23)%1)))
      })
      dandy1.puff.position.y=2.45+sin(t*2.6)*.1
      dandy1.puff.rotation.y=t*.7

      for(const u of updrafts){
        u.ribbons.forEach((r,i)=>{
          const frac=((t*.55+i/u.ribbons.length)%1)
          r.position.y=u.minY+frac*(u.maxY-u.minY)
          r.scale.setScalar(.75+sin(frac*PI)*.42)
          r.material.opacity=sin(frac*PI)*.55
        })
      }

      snail.stalks.forEach((s,i)=>{
        s.rotation.z=(i?1:-1)*(.18+sin(t*2.5+i)*.1)
        s.rotation.x=sin(t*1.8+i)*.12
      })

      windChimes.swing=T.MathUtils.damp(windChimes.swing,0,2.2,dt)
      windChimes.root.rotation.z=sin(t*2.8)*(.04+windChimes.swing*.32)
      windChimes.root.rotation.x=cos(t*2.1)*(.03+windChimes.swing*.2)

      let litCount=0
      for(const ln of lanterns){
        if(ln.lit)litCount++
        ln.coreMat.color.set(ln.lit?0xfff2ba:0x5e708a)
        ln.coreMat.emissive.set(ln.lit?0xffb845:0x1a263b)
        ln.coreMat.emissiveIntensity=ln.lit?1.4+.15*sin(t*5+ln.id):.35
        ln.light.intensity=T.MathUtils.damp(ln.light.intensity,ln.lit?85:0,5,dt)
        ln.halo.material.opacity=ln.lit?.28+.06*sin(t*4+ln.id):0
      }

      doorLatchHook.active=(litCount>=3&&!st.completed)

      if(st.completed&&doorOpenProg<1){
        doorOpenProg=min(1,doorOpenProg+dt*.85)
        doorLeft.position.x=-2.25-doorOpenProg*2.6
        doorRight.position.x=2.25+doorOpenProg*2.6
        archBlossoms.forEach((fl,i)=>{
          fl.scale.setScalar(.2+doorOpenProg*1.2)
          fl.rotation.z=t+i
        })
        rainbowGroup.visible=true
      }

      // Dynamic Sky & Altitude-Aware Dawn Glow (higher you climb toward 20.5m, warmer the pre-dawn glow!)
      const climbFrac=clamp(focus.y/20.5,0,1)
      const clearNow=skyClear.clone().lerp(new T.Color(0x474278),climbFrac*.65)
      const targetSky=st.completed?skyDawn:(st.raining?skyRain:clearNow)
      scene.background.lerp(targetSky,min(1,dt*2.2))
      scene.fog.color.copy(scene.background)
      hemi.intensity=T.MathUtils.damp(hemi.intensity,st.completed?1.8:st.raining?.92:1.45,2.5,dt)
      dawnSun.intensity=T.MathUtils.damp(dawnSun.intensity,st.completed?2.0:st.raining?.68:1.45,2.5,dt)

      // World-Anchored 3D Rain Volume (fixed world Y 0..30m + XZ wrap — ZERO vertical jump coupling!)
      rainMat.opacity=T.MathUtils.damp(rainMat.opacity,st.raining&&!st.completed?.84:0,4,dt)
      if(rainMat.opacity>.02){
        const posAttr=rainGeo.attributes.position
        const cx=focus.x,cz=focus.z
        for(let i=0;i<rainCount;i++){
          const rp=rainPts[i]
          rp.wy-=30*dt
          rp.wx-=4.5*dt
          if(rp.wy<0)rp.wy+=30
          const wx=wrapCoord(rp.wx,cx,56)
          const wy=rp.wy
          const wz=wrapCoord(rp.wz,cz,56)
          const idx=i*6
          rainArr[idx]=wx;rainArr[idx+1]=wy;rainArr[idx+2]=wz
          rainArr[idx+3]=wx+.34;rainArr[idx+4]=wy+1.55;rainArr[idx+5]=wz
        }
        posAttr.needsUpdate=true
      }

      // World-Anchored Golden Dawn Pollen / Fireflies (fixed world Y + XZ wrap — 100% rock-steady when jumping!)
      pollenMat.opacity=st.raining&&!st.completed?.14:.85
      const pcx=focus.x,pcz=focus.z
      for(const pm of pollenMeshes){
        const wx=wrapCoord(pm.wx+sin(t*.45+pm.ph)*1.8,pcx,56)
        const wy=pm.wy+sin(t*1.1+pm.ph)*.65
        const wz=wrapCoord(pm.wz+cos(t*.4+pm.ph)*1.6,pcz,56)
        pm.m.position.set(wx,max(.6,wy),wz)
      }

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
      for(const m of mushrooms){
        m.capPivot.scale.y=T.MathUtils.damp(m.capPivot.scale.y,1,8,dt)
        m.capPivot.scale.x=T.MathUtils.damp(m.capPivot.scale.x,1,8,dt)
        m.capPivot.scale.z=T.MathUtils.damp(m.capPivot.scale.z,1,8,dt)
      }
    }
  }
}
