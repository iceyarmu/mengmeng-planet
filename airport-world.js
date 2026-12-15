import * as T from 'three'
import {group as G,box as B,ball as O,disc as D,paint} from './art.js'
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

// Custom Sculpted 3D Plush Bunny「小兔子跳跳」!
export function buildBunny(parent){
  const fur=new T.MeshStandardMaterial({color:0xfff7ec,roughness:.85})
  const pink=new T.MeshStandardMaterial({color:0xff9eb8,roughness:.75})
  const vest=new T.MeshStandardMaterial({color:0xff7489,roughness:.7})
  const dark=new T.MeshStandardMaterial({color:0x231a24,roughness:.3})
  const height=1.78
  const root=G(parent)
  root.name='小兔子跳跳'
  const pivot=G(root,0,height/2,0)
  const base=G(pivot,0,-height/2,0)

  const body=G(base,0,.64,0)
  O(body,vest,0,0,0,.38,.44,.32)
  O(body,fur,0,-.06,.16,.24,.26,.16)
  O(body,fur,0,-.18,-.33,.16) // Fluffy cotton tail!

  const head=G(body,0,.64,.02)
  O(head,fur,0,0,0,.44,.4,.39)
  O(head,pink,0,-.05,.38,.07,.05,.04)
  for(const s of [-1,1]){
    O(head,dark,s*.16,.05,.35,.052,.065,.035)
    O(head,0xffffff,s*.16-.014,.075,.38,.017).castShadow=false
    O(head,pink,s*.25,-.06,.31,.065,.03,.02).castShadow=false
  }
  const ears=[]
  for(const s of [-1,1]){
    const e=G(head,s*.18,.34,0)
    O(e,fur,0,.32,0,.12,.38,.1)
    O(e,pink,0,.32,.06,.07,.28,.05)
    e.rotation.z=-s*.18
    ears.push(e)
  }
  const arms=[],legs=[]
  for(const s of [-1,1]){
    const a=G(body,s*.35,.22,0)
    O(a,fur,0,-.18,0,.11,.24,.11)
    arms.push(a)
    const l=G(base,s*.18,.36,0)
    O(l,fur,0,-.18,.04,.14,.2,.2)
    legs.push(l)
  }
  let stride=0
  function animate(t,dt,walking,air,dizzy=false,action=''){
    stride+=dt*(walking?12:2)
    const sw=walking?sin(stride):0
    pivot.position.y=height/2+(walking?abs(sw)*.08:sin(t*3)*.015)
    head.rotation.z=sin(t*2)*.05
    ears.forEach((e,i)=>{
      const s=i*2-1
      e.rotation.z=-s*(.18+(air?.35:abs(sw)*.15))
      e.rotation.x=air?-.45:sin(t*3+i)*.06
    })
    for(let i=0;i<2;i++){
      const s=i*2-1
      legs[i].rotation.x=air?-.55:sw*s*.78
      arms[i].rotation.x=-sw*s*.65
      arms[i].rotation.z=s*(air?1.5:action==='wave'&&i===1?2.1+.4*sin(t*12):.25)
    }
  }
  animate(0,0,false,false)
  return {root,pivot,height,animate}
}

// Giant Sculpted Clockwork Baggage Guard Robot!
function buildBaggageGuard(parent,x,y,z){
  const root=G(parent,x,y,z)
  const brass=new T.MeshStandardMaterial({color:0xd9a148,roughness:.38,metalness:.4})
  const steel=new T.MeshStandardMaterial({color:0x4b5c78,roughness:.45,metalness:.35})
  const red=new T.MeshStandardMaterial({color:0xd63649,roughness:.45})
  const visorMat=new T.MeshStandardMaterial({color:0x4ff5ff,emissive:0x1aa8cc,emissiveIntensity:1.1})

  const bodyPivot=G(root,0,1.4,0)
  // Giant brass-framed vintage suitcase body!
  B(bodyPivot,0x33476b,0,1.3,0,2.8,2.5,2.2,.25)
  B(bodyPivot,brass,0,1.3,0,2.92,.25,2.32,.05)
  B(bodyPivot,brass,0,2.3,0,2.92,.22,2.32,.05)
  // Cute customs cap & glowing visor head
  const head=G(bodyPivot,0,2.85,0)
  B(head,steel,0,0,0,1.7,1.0,1.4,.22)
  const visor=B(head,visorMat,0,.05,.72,1.35,.42,.1,.04)
  D(head,0x25324d,0,.62,0,.95,.26)
  O(head,glowMat(0xffd86b),0,.68,.88,.14).castShadow=false

  // Articulated mechanical arms (tied with Mengmeng's White Hoodie Strings in Phase 3!)
  const arms=[]
  for(const s of [-1,1]){
    const a=G(bodyPivot,s*1.75,1.8,0)
    B(a,steel,0,-.7,0,.55,1.5,.55,.16)
    O(a,red,0,-1.55,0,.38)
    arms.push(a)
  }
  // Tied ribbon wrap around torso/arms shown when defeated!
  const bowTie=new T.Mesh(new T.TorusGeometry(1.75,.14,8,28),glowMat(0xffffff,.95))
  bowTie.rotation.x=PI/2;bowTie.position.set(0,1.4,0);bowTie.visible=false
  bodyPivot.add(bowTie)

  // GIANT SPINNING GOLDEN WIND-UP KEY ON BACK (Bunny jumps up & yanks it when Guard kneels!)
  const keyPivot=G(bodyPivot,0,1.6,-1.35)
  D(keyPivot,brass,0,0,0,.22,.9).rotation.x=PI/2
  const keyRingL=new T.Mesh(new T.TorusGeometry(.52,.12,8,20),brass)
  keyRingL.position.set(-.45,0,-.52);keyPivot.add(keyRingL)
  const keyRingR=new T.Mesh(new T.TorusGeometry(.52,.12,8,20),brass)
  keyRingR.position.set(.45,0,-.52);keyPivot.add(keyRingR)

  // Stomping legs
  const legs=[]
  for(const s of [-1,1]){
    const l=G(root,s*.78,1.1,0)
    B(l,steel,0,-.55,0,.65,1.1,.85,.14)
    legs.push(l)
  }

  // Expanding security scanner wave ring
  const waveRing=new T.Mesh(
    new T.TorusGeometry(2.0,.14,8,36),
    glowMat(0xff6b88,.0)
  )
  waveRing.rotation.x=PI/2;waveRing.position.set(x,y+.35,z)
  parent.add(waveRing)

  return {root,bodyPivot,head,visorMat,arms,legs,keyPivot,bowTie,waveRing}
}

export function buildAirportWorld(){
  const scene=new T.Scene()
  scene.background=new T.Color(0x131d36)
  scene.fog=new T.FogExp2(0x14203b,.0085)

  const solids=[]
  const hooks=[]
  const buttons=[]
  const conveyors=[]  // {minX,maxX,minZ,maxZ,y,vx,vz,tex}
  const addSolid=(x,z,w,d,h,low=0,tag='')=>{
    const b=new T.Box3(new T.Vector3(x-w/2,low,z-d/2),new T.Vector3(x+w/2,h,z+d/2))
    b.tag=tag
    solids.push(b)
    return b
  }

  // ===== Bright Modern Airport Terminal Lighting =====
  scene.add(new T.HemisphereLight(0xdcf0ff,0xffd7bd,1.45))
  const sun=new T.DirectionalLight(0xfff4df,1.55)
  sun.position.set(16,32,18)
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,far:95})
  sun.shadow.normalBias=.03
  scene.add(sun)

  const towerGlow=new T.PointLight(0xffd282,95,30,1.4)
  towerGlow.position.set(0,14.5,-17.0);scene.add(towerGlow)

  // ===== TERMINAL FLOOR & CURVED STEEL ARCH CEILING (56 x 54) =====
  const floorTex=paint(c=>{
    c.fillStyle='#dce6f2';c.fillRect(0,0,512,512)
    c.strokeStyle='#b8c9de';c.lineWidth=4
    for(let i=0;i<=8;i++){
      c.beginPath();c.moveTo(i*64,0);c.lineTo(i*64,512);c.stroke()
      c.beginPath();c.moveTo(0,i*64);c.lineTo(512,i*64);c.stroke()
    }
    c.fillStyle='rgba(255,220,145,0.16)';c.fillRect(0,220,512,72)
  })
  floorTex.wrapS=floorTex.wrapT=T.RepeatWrapping;floorTex.repeat.set(5,5)
  B(scene,new T.MeshStandardMaterial({map:floorTex,roughness:.42}),0,-.2,0,56,.4,54,0).castShadow=false

  // Curved Airport Terminal Steel Roof Arches!
  const archMat=new T.MeshStandardMaterial({color:0x364a6e,roughness:.5,metalness:.35})
  for(const az of [-22,-11,0,11,22]){
    const arch=new T.Mesh(new T.TorusGeometry(27.5,.45,8,36,PI),archMat)
    arch.position.set(0,4.5,az)
    scene.add(arch)
    // Hanging warm terminal skylight bars
    O(scene,glowMat(0xfff1c9),0,24.5,az,2.2,.25,.45).castShadow=false
  }

  // North Panoramic Glass Window overlooking 3D Illuminated Beijing Airport Runway!
  const runway=G(scene,0,0,-34)
  B(runway,0x1d2638,0,-.2,-6,110,.4,26,0).castShadow=false
  for(let rx=-42;rx<=42;rx+=10){
    B(runway,0xfff6d8,rx,.04,-6,5,.05,.7,0).castShadow=false
    O(runway,glowMat(0x69e2ff),rx,.3,4,.28).castShadow=false
    O(runway,glowMat(0xffd770),rx,.3,-15,.28).castShadow=false
  }
  // Parked Starlight Airliner Silhouette outside the terminal window!
  const jet=G(runway,14,2.8,-9);jet.rotation.y=-.35
  D(jet,0xf4f7fc,0,0,0,1.6,15).rotation.z=PI/2
  B(jet,0xe6eef7,0,-.2,0,3.2,.35,14,.1)
  B(jet,0xc81f38,-6.6,2.2,0,2.8,3.6,.35,.1)

  // Glowing Digital Airport Arrival Board (Center North Wall high above Tower!)
  const boardTex=paintRect(512,256,c=>{
    c.fillStyle='#0e1c36';c.fillRect(0,0,512,256)
    c.strokeStyle='#ffd875';c.lineWidth=10;c.strokeRect(8,8,496,240)
    c.fillStyle='#ffe28a';c.font='bold 38px monospace';c.textAlign='center'
    c.fillText('PEK · 北京国际机场 T3',256,64)
    c.fillStyle='#7af7cf';c.font='bold 34px sans-serif'
    c.fillText('✈️ SYD 悉尼 → PEK 北京  已落地',256,136)
    c.fillStyle='#ff9cb4';c.font='bold 30px sans-serif'
    c.fillText('♥ 贵宾行李：布布（请前往塔顶接机）',256,204)
  })
  const board=new T.Mesh(new T.PlaneGeometry(13.5,5.6),new T.MeshBasicMaterial({map:boardTex}))
  board.position.set(0,18.2,-25.8);scene.add(board)

  // ===== ZONE 1: ARRIVAL HALL + MOVING BAGGAGE CAROUSEL + TRUE 3-HERO CUSTOMS GATE! =====
  // Moving Rubber Conveyor Belt (carrying players & colorful suitcases eastward -> x: -12 -> +10, z: 12.5)
  const beltTex=paintRect(256,256,c=>{
    c.fillStyle='#2a303d';c.fillRect(0,0,256,256)
    c.fillStyle='#ffd454'
    for(let x=0;x<256;x+=64){
      c.beginPath();c.moveTo(x+14,40);c.lineTo(x+44,128);c.lineTo(x+14,216);c.lineTo(x+30,216);c.lineTo(x+60,128);c.lineTo(x+30,40);c.fill()
    }
  })
  beltTex.wrapS=beltTex.wrapT=T.RepeatWrapping;beltTex.repeat.set(6,1)
  B(scene,new T.MeshStandardMaterial({map:beltTex,roughness:.75}),-1.0,.35,12.5,22,.7,3.4,.08)
  addSolid(-1.0,12.5,22,3.4,.72,0,'belt1')
  conveyors.push({minX:-12,maxX:10,minZ:10.8,maxZ:14.2,y:.72,vx:3.4,vz:0,tex:beltTex})

  // Decorative sculpted suitcases with handles, straps & bright travel tags on belt 1!
  const beltBags=[0xe85a6f,0x4cb8b0,0xf5be4f].map((col,i)=>{
    const bag=G(scene,-9+i*7,1.25,12.5)
    B(bag,col,0,0,0,1.55,1.08,1.1,.16)
    B(bag,0xfff3d1,0,0,0,1.6,.18,1.14,.04)
    B(bag,0x2b364d,0,.64,0,.52,.18,.14,.04) // Handle!
    B(bag,0xffe06b,.52,.15,.57,.32,.22,.04,.02) // Airport luggage tag!
    return bag
  })

  // CUSTOMS BARRIER WALL splitting Arrival Hall (z > 4.5) from Sorting Mezzanine (z < 4.5)!
  // Sleek modern Beijing T3 transparent glass partition with brushed steel frame — preserves full panoramic sightline to Bubu's Tower!
  const partitionGlassMat=new T.MeshStandardMaterial({color:0xa8e8ff,transparent:true,opacity:.18,roughness:.1,metalness:.1})
  const steelFrameMat=new T.MeshStandardMaterial({color:0x3f567d,roughness:.35,metalness:.45})
  for(const side of [-1,1]){
    const cx=side*15.5
    // Lower solid steel waist barrier
    B(scene,steelFrameMat,cx,.75,4.5,21,1.5,.85,.1)
    // Top horizontal steel transom beam
    B(scene,steelFrameMat,cx,6.75,4.5,21,.5,.85,.08)
    // Transparent panoramic security glass pane
    B(scene,partitionGlassMat,cx,4.0,4.5,20.6,5.0,.22,0).castShadow=false
    // Vertical brushed steel mullions
    for(let mx=6.0;mx<=25.0;mx+=4.75){
      B(scene,steelFrameMat,side*mx,3.8,4.5,.38,6.0,.7,.06)
    }
  }
  addSolid(-15.5,4.5,21,.9,9.5)
  addSolid(15.5,4.5,21,.9,9.5)

  // Glowing Overhead Customs Gate Header Sign!
  const gateSignTex=paintRect(512,128,c=>{
    c.fillStyle='#142342';c.fillRect(0,0,512,128)
    c.strokeStyle='#ffd875';c.lineWidth=8;c.strokeRect(6,6,500,116)
    c.fillStyle='#ffe594';c.font='bold 42px sans-serif';c.textAlign='center'
    c.fillText('🛃 海关分拣闸门 · CUSTOMS',256,80)
  })
  const gateSign=new T.Mesh(new T.PlaneGeometry(9.6,2.1),new T.MeshBasicMaterial({map:gateSignTex}))
  gateSign.position.set(0,8.65,4.96);scene.add(gateSign)
  // Center Customs Sliding Blast Gate (x ∈ [-5.0, +5.0], opens ONLY via 3-Hero Teamwork!)
  const customsGate=G(scene,0,3.2,4.5)
  B(customsGate,0xd6485b,0,0,0,10.0,6.4,.7,.14)
  B(customsGate,0xffe194,0,0,.38,8.6,.38,.08,.03)
  B(customsGate,0xffe194,0,1.6,.38,8.6,.22,.08,.02)
  B(customsGate,0xffe194,0,-1.6,.38,8.6,.22,.08,.02)
  const customsBlocker=addSolid(0,4.5,10.2,1.1,7.8,0,'customsGate')

  // Co-op Piece 1A: Heavy Security Floor Plate (-8.2, 0, 8.2) -> ONLY depresses when Bear Brother stands on it (or places a Heavy Crate)!
  D(scene,0x6e4e35,-8.2,.12,8.2,1.8,.24)
  const coopPlate=D(scene,0xffbe48,-8.2,.38,8.2,1.5,.28)
  const plateSignTex=paintRect(256,128,c=>{
    c.fillStyle='#241a38';c.fillRect(0,0,256,128)
    c.strokeStyle='#ffbe48';c.lineWidth=8;c.strokeRect(6,6,244,116)
    c.fillStyle='#ffe28a';c.font='bold 34px sans-serif';c.textAlign='center'
    c.fillText('⚖️ 重型踏板',128,54)
    c.fillStyle='#fff6dc';c.font='bold 24px sans-serif'
    c.fillText('熊哥哥 / 重箱压住',128,98)
  })
  const plateSign=new T.Mesh(new T.PlaneGeometry(2.6,1.3),new T.MeshBasicMaterial({map:plateSignTex}))
  plateSign.position.set(-8.2,2.15,5.3);scene.add(plateSign)
  // Visual glowing power cable linking Heavy Floor Plate -> Pink Bunny Vent Shutter!
  const plateCableMat=new T.MeshStandardMaterial({color:0xff6680,emissive:0xc92a48,emissiveIntensity:.85})
  B(scene,plateCableMat,-11.5,.06,8.2,6.6,.12,.22,0).castShadow=false
  B(scene,plateCableMat,-14.8,.06,6.7,.22,.12,3.1,0).castShadow=false
  // Co-op Piece 1B: Movable Heavy Suitcase Crate near arrival hall (-14.5, 0, 14.0) (Bear Brother can also lift this to step up to East Duty-Free Shelf!)
  const lobbyCrate=G(scene,-14.5,0,14.0)
  B(lobbyCrate,0xd98a3b,0,.75,0,1.65,1.5,1.65,.16)
  B(lobbyCrate,0xfff2c9,0,.75,0,1.72,.2,1.72,.04)

  // Co-op Piece 2: High Pink Bunny Ventilation Duct on Left Wall (-14.8, y=4.0, z=4.5) -> Leads into Glass Control Booth (-14.8, 0.55, 0.2)!
  B(scene,0xff9eb8,-14.8,3.6,6.8,3.4,.5,3.4,.12) // Entry platform (high — Bunny double-jumps up!)
  addSolid(-14.8,6.8,3.4,3.4,3.88,3.3,'bunnyVentLedge')
  const ventArch=new T.Mesh(new T.TorusGeometry(1.1,.18,8,20),glowMat(0xff9eb8,.92))
  ventArch.position.set(-14.8,5.1,5.1);scene.add(ventArch)
  const ventShutter=D(scene,0xd6485b,-14.8,5.1,5.05,1.02,.18)
  ventShutter.rotation.x=PI/2
  const bunnySignTex=paintRect(256,128,c=>{
    c.fillStyle='#4a1c36';c.fillRect(0,0,256,128)
    c.strokeStyle='#ff9eb8';c.lineWidth=8;c.strokeRect(6,6,244,116)
    c.fillStyle='#ffd6e5';c.font='bold 34px sans-serif';c.textAlign='center'
    c.fillText('🐰 跳跳通风口',128,58)
    c.fillStyle='#fff';c.font='bold 22px sans-serif'
    c.fillText('二段跳上台按 E 钻入',128,98)
  })
  const bunnySign=new T.Mesh(new T.PlaneGeometry(2.8,1.35),new T.MeshBasicMaterial({map:bunnySignTex}))
  bunnySign.position.set(-14.8,7.05,5.1);scene.add(bunnySign)
  // Glass-walled Control Booth behind wall (-14.8, 0, 0.2) — keeps Bunny strictly inside until Master Lever opens the Customs Gate!
  B(scene,0xd9e8f5,-14.8,.25,0.2,6.4,.5,6.4,.1)
  addSolid(-14.8,0.2,6.4,6.4,.55)
  const boothGlassMat=new T.MeshStandardMaterial({color:0x9cecff,transparent:true,opacity:.26,roughness:.12})
  // West & North fixed glass walls of booth
  B(scene,boothGlassMat,-18.0,2.8,0.2,.3,5.2,6.6,0).castShadow=false
  addSolid(-18.0,0.2,.4,6.8,6.0,0,'boothWall')
  B(scene,boothGlassMat,-14.8,2.8,-3.0,6.6,5.2,.3,0).castShadow=false
  addSolid(-14.8,-3.0,6.8,.4,6.0,0,'boothWall')
  // East sliding glass booth door (opens automatically when Customs Gate opens!)
  const boothDoor=B(scene,boothGlassMat,-11.6,2.8,0.6,.3,5.2,7.2,0)
  boothDoor.castShadow=false
  const boothDoorBlocker=addSolid(-11.6,0.6,.45,7.4,6.0,0,'boothDoor')
  const boothBtn=D(scene,0x49e8a8,-14.8,.75,-1.2,.85,.35)

  // Co-op Piece 3: High Customs Master Lever Deck (0, y=6.8, z=5.8) -> Reached by Mengmeng's White Hoodie Strings once Booth Button lowers the hook!
  B(scene,0x4c6896,0,6.6,5.8,6.0,.5,3.0,.12)
  addSolid(0,5.8,6.0,3.0,6.88,6.3,'leverDeck')
  const masterLever=G(scene,0,6.9,5.2)
  B(masterLever,0xffd75e,0,.6,0,.22,1.3,.22,.05)
  O(masterLever,0xd62839,0,1.35,0,.3)

  // West High Boarding Sign Platform (-21.0, y=5.5, z=15.0) -> Bunny Super-Jump Button #1!
  B(scene,0x314a75,-21.0,5.3,15.0,5.2,.5,4.2,.12)
  addSolid(-21.0,15.0,5.2,4.2,5.58,5.0)
  // East Duty-Free Toy Counter (19.5, y=2.95, z=14.5) -> Bear Brother Crate-Step Button #2!
  B(scene,0xf5b87a,19.5,1.48,14.5,5.6,2.95,5.2,.18)
  B(scene,0xff6b82,19.5,2.9,14.5,5.85,.22,5.45,.08)
  B(scene,0xfff6e0,18.2,3.45,16.2,.9,.9,.9,.08) // Cute wrapped gift box prop!
  B(scene,0x6bd8ff,20.9,3.35,16.0,.7,.7,.7,.08)
  addSolid(19.5,14.5,5.6,5.2,2.98)

  // ===== ZONE 2: EAST PAPER AIRPLANE LAUNCH MEZZANINE & 4 SKY RADAR RINGS! =====
  // Raised East Runway Deck (17.5, y=4.6, z=-3.5) with ramp stairs up from Sorting Floor
  for(let i=0;i<5;i++){
    const sy=(i+1)*.92
    B(scene,0x59749e,10.5+i*1.1,sy/2,1.2,1.2,sy,3.6,.06)
    addSolid(10.5+i*1.1,1.2,1.2,3.6,sy,0,'eastStair')
  }
  B(scene,0x4c6896,18.2,2.3,-3.5,8.6,4.6,9.2,.2)
  addSolid(18.2,-3.5,8.6,9.2,4.65,0,'launchDeck')

  // Sculpted Free-Flying 3D Red-and-White Paper Airplane on Launch Pad! (18.2, 5.2, -3.5)
  const plane=G(scene,18.2,5.25,-3.5)
  const pGeo=new T.BufferGeometry()
  pGeo.setAttribute('position',new T.BufferAttribute(new Float32Array([
    0,0,2.0,  -1.8,.2,-1.3,  -.2,.02,-1.1,
    0,0,2.0,  .2,.02,-1.1,   1.8,.2,-1.3,
    0,0,2.0,  -.2,.02,-1.1,  0,-.55,-.9,
    0,0,2.0,  0,-.55,-.9,    .2,.02,-1.1
  ]),3))
  pGeo.computeVertexNormals()
  const pMesh=new T.Mesh(pGeo,new T.MeshStandardMaterial({color:0xfff8eb,side:T.DoubleSide,roughness:.35}))
  pMesh.castShadow=true;plane.add(pMesh)
  B(plane,0xc81f38,0,.08,.1,.26,.06,2.4,.01)

  // 4 Glowing Sky Radar Rings (Flying through all 4 powers up the Skybridge Escalator to the High Baggage Tower!)
  const radarSpecs=[
    [12.0,11.0,-8.0],
    [0.0,13.5,-6.0],
    [-12.5,12.5,2.0],
    [-3.0,11.5,11.0]
  ]
  const radarRings=radarSpecs.map(([rx,ry,rz],i)=>{
    const node=G(scene,rx,ry,rz)
    const mat=glowMat(0x6bf2ff,.92)
    const torus=new T.Mesh(new T.TorusGeometry(2.6,.2,10,32),mat)
    node.add(torus)
    return {id:i,pos:new T.Vector3(rx,ry,rz),node,torus,mat,passed:false}
  })

  // Powered Skybridge Escalator (z: -0.9 -> -10.4, y: 0.94 -> 9.34) — 10 sleek steps, materializes solid when all 4 Radar Rings lit!
  const skybridgeGroup=G(scene,0,0,-6.0)
  const skybridgeSolids=[]
  for(let i=0;i<10;i++){
    const sy=.935*(i+1),sz=-.95-i*1.04
    B(skybridgeGroup,0x7af2d8,0,sy-.18,sz+6.0,5.4,.36,1.25,.08)
    for(const s of [-1,1]){
      B(skybridgeGroup,glowMat(0xffe194,.85),s*2.65,sy+.55,sz+6.0,.14,.85,1.25,0).castShadow=false
    }
    const sb=addSolid(0,sz,5.4,1.25,sy,sy-.4,'skybridge')
    sb.min.y=999;sb.max.y=999 // Inactive until 4 Radar Rings completed!
    skybridgeSolids.push({box:sb,y:sy,z:sz})
  }
  skybridgeGroup.visible=false

  // ===== ZONE 3: X-RAY SCANNER LOW TUNNEL (0, 0, -2.5) — Plush Ball Mengmeng Only! =====
  B(scene,0x344666,-6.5,2.0,-3.5,5.6,1.6,4.2,.16)
  addSolid(-6.5,-3.5,5.6,4.2,2.8,1.18,'xrayTunnel')
  for(const sx of [-9.1,-3.9]){
    B(scene,0x27354d,sx,.6,-3.5,.5,1.2,4.0,0)
    addSolid(sx,-3.5,.5,4.0,1.2)
  }
  // Glowing blue X-ray curtain strips on front/back
  B(scene,glowMat(0x69e2ff,.38),-6.5,.6,-1.4,4.8,1.15,.08,0).castShadow=false

  // ===== ZONE 4: HIGH BAGGAGE SORTING TOWER ARENA (0, y=9.2, z=-17.5) =====
  B(scene,0x314366,0,4.6,-17.5,22.0,9.2,13.5,.28)
  B(scene,0x495e87,0,9.25,-17.5,21.4,.18,12.8,.08)
  addSolid(0,-17.5,22.0,13.5,9.34,0,'bossArena')

  // Glowing Glass Customs Showcase holding BUBU at North Back of Arena! (0, 9.35, -22.6)
  const showcase=G(scene,0,9.35,-22.6)
  const glassDome=new T.Mesh(
    new T.CylinderGeometry(2.1,2.1,3.6,24),
    new T.MeshStandardMaterial({color:0x94ecff,transparent:true,opacity:.32,roughness:.1})
  )
  glassDome.position.y=1.8;showcase.add(glassDome)
  D(showcase,0xffd86b,0,.12,0,2.2,.24)
  D(showcase,0xffd86b,0,3.62,0,2.2,.24)

  // Giant Clockwork Baggage Guard Boss!
  const guard=buildBaggageGuard(scene,0,9.34,-17.2)

  // Throwable Heavy Yellow Boss Baggage Crates on Arena Floor (for Bear Brother!)
  const bossCrate=G(scene,-6.5,9.34,-14.0)
  B(bossCrate,0xffbe42,0,.7,0,1.5,1.4,1.5,.16)
  B(bossCrate,0xc81f38,0,.7,0,1.58,.24,1.58,.04)

  // Playful Airport Electronic Luggage Scale in Arrival Hall (8.5, 0, 17.5)!
  const scaleGroup=G(scene,8.5,0,17.5)
  B(scaleGroup,0x344668,0,.15,0,2.2,.3,2.2,.08)
  B(scaleGroup,0x78e6ff,0,.32,0,1.65,.06,1.65,.03)
  B(scaleGroup,0x25324d,0,1.1,-1.05,.22,1.8,.22,.04)
  const scaleTex=paintRect(256,128,c=>{
    c.fillStyle='#0e2138';c.fillRect(0,0,256,128)
    c.strokeStyle='#78ecff';c.lineWidth=8;c.strokeRect(6,6,244,116)
    c.fillStyle='#ffe28a';c.font='bold 34px monospace';c.textAlign='center'
    c.fillText('⚖️ 000g',128,60)
    c.fillStyle='#9cf7d8';c.font='bold 22px sans-serif'
    c.fillText('站上来称称毛绒体重!',128,100)
  })
  const scaleScreen=new T.Mesh(new T.PlaneGeometry(1.75,.88),new T.MeshBasicMaterial({map:scaleTex}))
  scaleScreen.position.set(0,2.1,-1.0);scaleGroup.add(scaleScreen)

  // Hidden Control Room Postcard #1 (-16.8, 1.4, -1.8) & Back Tower Postcard #2 (9.2, 10.3, -22.8) — Spoiler-Free!
  const boothPhoto=makePolaroid3D(scene,-16.8,1.4,-1.8,makePostcardTexture('pek-t3'),.5)
  const towerPhoto=makePolaroid3D(scene,9.2,10.3,-22.8,makePostcardTexture('airport-reunion'),-.4)

  // ===== MENGMENG EXCLUSIVE WHITE HOODIE STRING HOOKS! =====
  function addHook(id,x,y,z,kind,label,radius=10.5){
    const node=G(scene,x,y,z)
    O(node,glowMat(0x9cf0ff),0,0,0,.28).castShadow=false
    const ring=new T.Mesh(new T.TorusGeometry(.56,.08,8,24),glowMat(0xfff1a8,.95))
    node.add(ring)
    hooks.push({id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius})
  }
  // Hook 1: Lowers ONLY after Bunny hits the Control Booth button!
  addHook('customs-hook',0,8.2,7.2,'swing','萌萌白帽绳荡上闸门控制台！',11.0)
  hooks.find(h=>h.id==='customs-hook').active=false
  // Hook 2: Ceiling Beam Button #3 Hook!
  addHook('beam-hook',-13.5,8.6,-8.5,'swing','萌萌白帽绳荡向高空横梁',11.5)
  B(scene,0x445a82,-13.5,6.8,-9.5,4.2,.5,4.2,.12)
  addSolid(-13.5,-9.5,4.2,4.2,7.08,6.5,'beamPlatform')
  // Hook 3: Boss Phase 3 — Tie up the Guard's mechanical arms!
  addHook('guard-tie',0,11.6,-17.2,'boss','萌萌白帽绳把发条守卫手臂扎成蝴蝶结！',11.5)
  hooks.find(h=>h.id==='guard-tie').active=false

  // ===== 6 HIDDEN RED-RIBBON BUTTONS (Each rewards a specific hero or airplane!) =====
  const btnSpecs=[
    {id:0,x:-6.5,y:.62,z:-3.5,label:'X 光安检机暗道里的红丝带纽扣（萌萌缩球！）'},
    {id:1,x:-21.0,y:6.4,z:15.0,label:'西侧高空登机牌顶上的红丝带纽扣（小兔超高跳！）'},
    {id:2,x:19.5,y:3.82,z:14.5,label:'东侧免税玩具柜顶的红丝带纽扣（熊哥哥搬箱垫脚！）'},
    {id:3,x:-13.5,y:7.9,z:-9.5,label:'安检厅高空横梁上的红丝带纽扣（萌萌白帽绳！）'},
    {id:4,x:14.0,y:14.2,z:8.0,label:'机场大厅高空的纸飞机彩蛋纽扣（开纸飞机摘！）'},
    {id:5,x:-9.2,y:10.15,z:-22.8,label:'行李塔顶背面的红丝带纽扣'}
  ]
  for(const sp of btnSpecs){
    const mesh=makeButtonToken(scene,sp.x,sp.y,sp.z)
    buttons.push({...sp,baseY:sp.y,mesh,collected:false})
  }

  let gateProg=0,waveR=0,waveTimer=0

  function unlockSkybridge(){
    skybridgeGroup.visible=true
    for(const item of skybridgeSolids){
      item.box.min.y=item.y-.45
      item.box.max.y=item.y
    }
  }

  return {
    scene,solids,hooks,buttons,conveyors,
    customsGate,customsBlocker,coopPlate,lobbyCrate,boothBtn,masterLever,
    plane,radarRings,skybridgeGroup,showcase,glassDome,guard,bossCrate,
    boothPhoto,towerPhoto,unlockSkybridge,
    get waveR(){return waveR},
    update(t,dt,st){
      // Animate moving conveyor belt texture & luggage!
      beltTex.offset.x-=dt*.9
      beltBags.forEach((b,i)=>{
        b.position.x=-11+((t*3.2+i*7.3)%22)
      })

      // Co-op Plate sinks & opens Pink Bunny Vent Shutter when Bear Brother (or crate) stands on it!
      coopPlate.position.y=T.MathUtils.damp(coopPlate.position.y,st.platePressed?.18:.38,9,dt)
      ventShutter.position.y=T.MathUtils.damp(ventShutter.position.y,st.platePressed?7.2:5.1,8,dt)
      plateCableMat.color.set(st.platePressed?0x49f0a4:0xff6680)
      plateCableMat.emissive.set(st.platePressed?0x18a866:0xc92a48)

      // Customs Gate & Control Booth Glass Door open smoothly once Master Lever pulled!
      if(st.gateOpen&&gateProg<1){
        gateProg=min(1,gateProg+dt*1.6)
        customsGate.position.y=3.2+gateProg*6.6
        boothDoor.position.y=2.8+gateProg*5.8
        masterLever.rotation.x=-gateProg*.9
        if(gateProg>.6){
          customsBlocker.min.set(999,999,999);customsBlocker.max.set(999,999,999)
          boothDoorBlocker.min.set(999,999,999);boothDoorBlocker.max.set(999,999,999)
        }
      }

      // Radar rings spin & pulse
      for(const r of radarRings){
        r.node.visible=!r.passed
        if(!r.passed){
          r.torus.rotation.y=t*1.6+r.id
          r.torus.scale.setScalar(1+.06*sin(t*4+r.id))
        }
      }

      // Showcase glass lowers when Guard defeated!
      glassDome.visible=!st.bossDefeated

      // Giant Clockwork Baggage Guard animation!
      if(st.bossDefeated){
        guard.bodyPivot.position.y=T.MathUtils.damp(guard.bodyPivot.position.y,1.1,5,dt)
        guard.visorMat.color.set(0x7af7b8);guard.visorMat.emissive.set(0x28b878)
        guard.bowTie.visible=true
        guard.waveRing.material.opacity=0
        waveR=0
      }else{
        guard.keyPivot.rotation.z+=dt*(st.guardState==='kneel'?.5:5.5)
        const kneel=st.guardState==='kneel'
        const tie=st.guardState==='tie'
        guard.bodyPivot.position.y=T.MathUtils.damp(guard.bodyPivot.position.y,kneel?.25:1.4+abs(sin(t*3.5))*.18,6,dt)
        guard.bodyPivot.rotation.x=T.MathUtils.damp(guard.bodyPivot.rotation.x,kneel?.35:0,6,dt)
        guard.visorMat.color.set(kneel||tie?0xffd764:0xff5e78)
        guard.visorMat.emissive.set(kneel||tie?0xc98a18:0xb81c36)
        guard.arms.forEach((a,i)=>{
          a.rotation.x=tie?sin(t*14)*(i?1:-1)*.8:sin(t*3.5+i*PI)*.55
        })
        // Security scanner wave ring only fires while Guard is standing & patrolling!
        if(st.guardState==='patrol'&&st.skybridgeOpen){
          waveTimer+=dt
          if(waveTimer>4.4){waveTimer=0;waveR=1.8}
          if(waveR>0){
            waveR+=dt*5.4
            guard.waveRing.scale.setScalar(waveR/2.0)
            guard.waveRing.material.opacity=max(0,.85*(1-waveR/10.5))
            if(waveR>10.5)waveR=0
          }
        }else{
          waveR=0;guard.waveRing.material.opacity=0
        }
      }

      const tieHook=hooks.find(h=>h.id==='guard-tie')
      if(tieHook)tieHook.active=(st.guardState==='tie'&&!st.bossDefeated)

      boothPhoto.visible=!st.photoBooth
      towerPhoto.visible=!st.photoTower
      if(boothPhoto.visible)boothPhoto.rotation.y=.5+sin(t*1.5)*.14
      if(towerPhoto.visible)towerPhoto.rotation.y=-.4+sin(t*1.5)*.14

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
