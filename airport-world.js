import * as T from 'three'
import {group as G,box as B,ball as O,disc as D,fastBox as FB,fastDisc as FD} from './art.js'
import {makePostcardTexture} from './story-core.js'
import {
  createZoneManager,
  createShadowFollower,
  createInstancedBatch,
  createAtmosphereAlongZ
} from './world-stream.js'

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
  const ring=FD(root,new T.MeshStandardMaterial({color:0xd62442,emissive:0x660b1c,emissiveIntensity:.65,roughness:.35}),0,0,0,.44,.14)
  ring.rotation.x=PI/2
  root.add(new T.Mesh(new T.TorusGeometry(.42,.055,8,20),glowMat(0xffe194,.95)))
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
  O(body,fur,0,-.18,-.33,.16)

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
  B(bodyPivot,0x33476b,0,1.3,0,2.8,2.5,2.2,.25)
  B(bodyPivot,brass,0,1.3,0,2.92,.25,2.32,.05)
  B(bodyPivot,brass,0,2.3,0,2.92,.22,2.32,.05)

  const head=G(bodyPivot,0,2.85,0)
  B(head,steel,0,0,0,1.7,1.0,1.4,.22)
  B(head,visorMat,0,.05,.72,1.35,.42,.1,.04)
  FD(head,0x25324d,0,.62,0,.95,.26)
  O(head,glowMat(0xffd86b),0,.68,.88,.14).castShadow=false

  const arms=[]
  for(const s of [-1,1]){
    const a=G(bodyPivot,s*1.75,1.8,0)
    B(a,steel,0,-.7,0,.55,1.5,.55,.16)
    O(a,red,0,-1.55,0,.38)
    arms.push(a)
  }
  const bowTie=new T.Mesh(new T.TorusGeometry(1.75,.14,8,28),glowMat(0xffffff,.95))
  bowTie.rotation.x=PI/2;bowTie.position.set(0,1.4,0);bowTie.visible=false
  bodyPivot.add(bowTie)

  const keyPivot=G(bodyPivot,0,1.6,-1.35)
  FD(keyPivot,brass,0,0,0,.22,.9).rotation.x=PI/2
  const keyRingL=new T.Mesh(new T.TorusGeometry(.52,.12,8,20),brass)
  keyRingL.position.set(-.45,0,-.52);keyPivot.add(keyRingL)
  const keyRingR=new T.Mesh(new T.TorusGeometry(.52,.12,8,20),brass)
  keyRingR.position.set(.45,0,-.52);keyPivot.add(keyRingR)

  const legs=[]
  for(const s of [-1,1]){
    const l=G(root,s*.78,1.1,0)
    B(l,steel,0,-.55,0,.65,1.1,.85,.14)
    legs.push(l)
  }

  const waveRing=new T.Mesh(
    new T.TorusGeometry(2.0,.16,8,40),
    glowMat(0xff6b88,.0)
  )
  waveRing.rotation.x=PI/2;waveRing.position.set(x,y+.38,z)
  parent.add(waveRing)

  return {root,bodyPivot,head,visorMat,arms,legs,keyPivot,bowTie,waveRing}
}

// Colossal Macro-Scale Starlight Airliner (92m long — true It Takes Two plush-scale wonder!)
function buildMacroJet(parent,x,y,z,rotY=0,scale=1){
  const root=G(parent,x,y,z)
  root.rotation.y=rotY
  root.scale.setScalar(scale)
  const bodyMat=new T.MeshStandardMaterial({color:0xeef4fc,roughness:.36,metalness:.25})
  const bellyMat=new T.MeshStandardMaterial({color:0x9eb2cc,roughness:.5})
  const crimsonMat=new T.MeshStandardMaterial({color:0xc81f38,roughness:.4})
  const engineMat=new T.MeshStandardMaterial({color:0x3f4f6b,roughness:.45,metalness:.4})
  const winGlow=glowMat(0xffe49c,.95)

  // Fuselage cylinder + nose + tailcone
  const fuse=FD(root,bodyMat,0,0,0,4.6,64)
  fuse.rotation.x=PI/2
  const nose=new T.Mesh(new T.SphereGeometry(4.6,16,12),bodyMat)
  nose.scale.set(1,.92,2.1);nose.position.set(0,-.2,32)
  root.add(nose)
  const tail=new T.Mesh(new T.ConeGeometry(4.5,18,16),bodyMat)
  tail.rotation.x=-PI/2;tail.position.set(0,.4,-41)
  root.add(tail)
  // Crimson Starlight Ribbon Livery stripe along both sides!
  FB(root,crimsonMat,0,-.4,0,9.45,.85,60)
  // Cockpit visor glow
  FB(root,glowMat(0x7ef2ff,.88),0,1.6,37.8,3.6,1.1,2.2)
  // Glowing cabin passenger windows (left & right strips)
  FB(root,winGlow,4.62,1.15,2,.14,.8,48)
  FB(root,winGlow,-4.62,1.15,2,.14,.8,48)

  // Swept giant wings + twin engines + wingtip navigation strobes
  for(const s of [-1,1]){
    const wing=FB(root,bellyMat,s*21,-1.1,-2,38,.75,11.5)
    wing.rotation.y=-s*.32
    wing.rotation.z=s*.05
    // Twin jet engines under wings
    const eng=FD(root,engineMat,s*15,-3.6,2,2.2,8.5)
    eng.rotation.x=PI/2
    O(root,glowMat(0x8aefff,.7),s*15,-3.6,6.4,1.6).castShadow=false
    // Horizontal tail stabilizers
    const stab=FB(root,bellyMat,s*9.5,.9,-40,16,.5,5.5)
    stab.rotation.y=-s*.35
    // Navigation strobe (red port / green starboard)
    O(root,glowMat(s<0?0xff4d6d:0x52ff9a),s*38,.6,-7.5,.85).castShadow=false
  }
  // Towering Crimson Vertical Tail Fin
  const fin=FB(root,crimsonMat,0,8.2,-39,1.1,14.5,11)
  fin.rotation.x=-.26
  // Landing gear struts (if parked)
  for(const [gx,gz] of [[0,26],[-7.5,-3],[7.5,-3]]){
    FD(root,engineMat,gx,-6.2,gz,.55,5.5)
  }
  return root
}

// Reusable sculpted suitcase builder
function makeSuitcase(parent,x,y,z,col,sx=1.65,sy=1.12,sz=1.18){
  const bag=G(parent,x,y,z)
  B(bag,col,0,0,0,sx,sy,sz,.14)
  FB(bag,0xfff3d1,0,0,0,sx+.06,.2,sz+.05)
  FB(bag,0x2b364d,0,sy*.58,0,.55,.2,.16)
  FB(bag,0xffe06b,sx*.32,.14,sz*.52,.34,.22,.05)
  return bag
}

// =========================================================================
// CHAPTER 4 GRAND REBUILD: 340-UNIT 4-ZONE BEIJING AIRPORT T3 CONCOURSE!
// South Z=+36 -> North Z=-292 | Vista Shell Z=+120 -> -520 (640 units!)
// =========================================================================
export function buildAirportWorld(){
  const scene=new T.Scene()
  scene.background=new T.Color(0x13203b)
  // Controlled Linear Fog: crisp 0-130m, dreamy atmospheric perspective out to 650m!
  scene.fog=new T.Fog(0x13203b,130,650)

  const stream=createZoneManager(scene)
  const hooks=[]
  const buttons=[]
  const allConveyors=[]
  const allSolids=[] // fallback reference only; physics uses stream.getActiveSolids!

  const makeBox=(x,z,w,d,h,low=0,tag='')=>{
    const b=new T.Box3(new T.Vector3(x-w/2,low,z-d/2),new T.Vector3(x+w/2,h,z+d/2))
    b.tag=tag
    allSolids.push(b)
    return b
  }

  // ===== Dynamic Mood Atmosphere Along the 340m Journey =====
  const atmosphere=createAtmosphereAlongZ(scene,[
    {z:30,  bg:0x13203b,fog:0x142240,near:125,far:620}, // Zone 1: Crisp Midnight T3 Arrival Hall
    {z:-50, bg:0x112442,fog:0x13274a,near:135,far:650}, // Chute A: Cool Neon Sorting Speed Tunnel
    {z:-125,bg:0x14274a,fog:0x172b52,near:140,far:680}, // Zone 2: Expansive Sorting Canyon
    {z:-205,bg:0x1c254d,fog:0x222956,near:155,far:720}, // Zone 3: Soaring Skybridge Twilight
    {z:-275,bg:0x292752,fog:0x332d5e,near:165,far:780}  // Zone 4: 03:45 AM Beijing Pre-Dawn Horizon!
  ])

  // ===== Lighting + Dynamic Scrolling Shadow Follower =====
  scene.add(new T.HemisphereLight(0xdcf0ff,0xffd7bd,1.48))
  const sun=new T.DirectionalLight(0xfff4df,1.55)
  scene.add(sun,sun.target)
  const shadowFollower=createShadowFollower(sun,{
    offset:new T.Vector3(22,42,24),
    halfSize:30,
    mapSize:2048,
    near:4,
    far:130
  })

  // Key landmark point lights (sparingly placed for warm visual anchors!)
  const arrivalGlow=new T.PointLight(0xffdf9e,65,45,1.4)
  arrivalGlow.position.set(0,16,14);scene.add(arrivalGlow)
  const launchGlow=new T.PointLight(0x7ef2ff,70,46,1.35)
  launchGlow.position.set(0,15,-144);scene.add(launchGlow)
  const towerGlow=new T.PointLight(0xffd282,115,48,1.3)
  towerGlow.position.set(0,26,-262);scene.add(towerGlow)

  // =========================================================================
  // VISTA LAYER: PERMANENT 640-UNIT COLOSSAL BEIJING T3 SHELL + RUNWAY JETS!
  // Zero shadows, zero collision, InstancedMesh batched -> ultra-low Draw Calls!
  // =========================================================================
  const vista=G(scene,0,0,0)

  // 1) 36 Instanced Iconic T3 Curved Dragon-Scale Steel Roof Arches (Z: +68 -> -422)!
  const archGeo=new T.TorusGeometry(33.2,.55,8,34,PI)
  const archMat=new T.MeshStandardMaterial({color:0x364d75,roughness:.46,metalness:.42})
  const archItems=[]
  const skylightItems=[]
  const pillarItems=[]
  const ridgeItems=[]
  for(let i=0;i<36;i++){
    const az=68-i*14
    archItems.push({x:0,y:4.8,z:az})
    skylightItems.push({x:0,y:37.4,z:az,sx:6.8,sy:.32,sz:1.6})
    ridgeItems.push({x:0,y:38.2,z:az,sx:1.1,sy:.6,sz:14.2})
    // East & West towering curtain-wall columns
    pillarItems.push({x:-31.6,y:17,z:az,sx:.62,sy:34,sz:.62})
    pillarItems.push({x:31.6,y:17,z:az,sx:.62,sy:34,sz:.62})
  }
  vista.add(createInstancedBatch(archGeo,archMat,archItems))
  vista.add(createInstancedBatch(new T.BoxGeometry(1,1,1),glowMat(0xffe8ae,.92),skylightItems))
  // Beijing T3's famous crimson-gold spine truss running down the entire ceiling!
  vista.add(createInstancedBatch(
    new T.BoxGeometry(1,1,1),
    new T.MeshStandardMaterial({color:0xb83244,roughness:.55}),
    ridgeItems
  ))
  vista.add(createInstancedBatch(
    new T.BoxGeometry(1,1,1),
    new T.MeshStandardMaterial({color:0x3b527a,roughness:.45,metalness:.4}),
    pillarItems
  ))

  // Continuous horizontal roof tie-beams & translucent East/West panoramic glass walls (just 4 planes!)
  const glassCurtainMat=new T.MeshStandardMaterial({
    color:0x8fdcff,transparent:true,opacity:.11,roughness:.12,metalness:.1,side:T.DoubleSide,depthWrite:false
  })
  for(const side of [-1,1]){
    FB(vista,archMat,side*31.6,5.2,-175,1.0,1.2,495)
    FB(vista,archMat,side*31.6,18.0,-175,.8,.8,495)
    const wall=new T.Mesh(new T.PlaneGeometry(495,30),glassCurtainMat)
    wall.position.set(side*31.8,15.5,-175)
    wall.rotation.y=PI/2
    vista.add(wall)
  }

  // 2) Panoramic Beijing 3:30 AM Starry Sky & Pre-Dawn Horizon Dome (follows softly)
  const starGeo=new T.OctahedronGeometry(.55,0)
  const starItems=[]
  for(let i=0;i<150;i++){
    const a=i*2.39996
    const r=260+((i*37)%180)
    const sy=55+((i*23)%135)
    const sc=.7+(i%3)*.5
    starItems.push({
      x:cos(a)*r-40,y:sy,z:sin(a)*r-160,
      sx:sc,sy:sc,sz:sc,
      color:i%3===0?0xfff6d4:i%3===1?0xaee4ff:0xffd4e4
    })
  }
  vista.add(createInstancedBatch(starGeo,new T.MeshBasicMaterial({color:0xffffff}),starItems))

  // Glowing Pre-Dawn Northern Horizon Sky Backdrop behind Airport T3 (Z = -450)
  const northSkyTex=paintRect(512,256,c=>{
    const g=c.createLinearGradient(0,0,0,256)
    g.addColorStop(0,'#0e1836')
    g.addColorStop(.52,'#263466')
    g.addColorStop(.80,'#6e568c')
    g.addColorStop(.94,'#e89e82')
    g.addColorStop(1,'#ffd99c')
    c.fillStyle=g;c.fillRect(0,0,512,256)
    // Distant Beijing pre-dawn skyline silhouette
    c.fillStyle='rgba(16,22,46,0.72)'
    c.fillRect(0,206,512,50)
    for(let i=0;i<22;i++){
      const bx=i*24,bh=18+(i*19)%46
      c.fillRect(bx,208-bh,16,bh+4)
      c.fillStyle='rgba(255,222,140,0.65)'
      for(let wy=208-bh+6;wy<202;wy+=8)c.fillRect(bx+4,wy,3,3)
      c.fillStyle='rgba(16,22,46,0.72)'
    }
  })
  const northSky=new T.Mesh(
    new T.PlaneGeometry(780,220),
    new T.MeshBasicMaterial({map:northSkyTex,fog:false})
  )
  northSky.position.set(-40,86,-475)
  vista.add(northSky)

  // Glowing Crescent Moon high over the West runway
  O(vista,glowMat(0xfff5cc),-145,125,-340,12).castShadow=false
  O(vista,glowMat(0xffe4a0,.2),-145,125,-340,24).castShadow=false

  // 3) WEST PANORAMIC APRON, TAXIWAY LIGHT SEA & 3 COLOSSAL STARLIGHT AIRLINERS!
  FB(vista,0x182133,-145,-1.5,-180,220,1.2,720) // Apron tarmac
  FB(vista,0x222e45,-168,-.8,-180,38,.4,720)   // Outer main takeoff runway
  // Instanced Taxiway Blue Edge Lights & Runway Center Dashes!
  const runwayLightItems=[]
  const dashItems=[]
  for(let rz=110;rz>=-440;rz-=18){
    runwayLightItems.push({x:-46,y:.5,z:rz,color:0x69e2ff})
    runwayLightItems.push({x:-148,y:.6,z:rz,color:0xffd770})
    runwayLightItems.push({x:-188,y:.6,z:rz,color:0xffd770})
    dashItems.push({x:-168,y:-.5,z:rz,sx:1.4,sy:.1,sz:8.5})
  }
  vista.add(createInstancedBatch(
    new T.SphereGeometry(.55,8,6),
    new T.MeshBasicMaterial({color:0xffffff}),
    runwayLightItems
  ))
  vista.add(createInstancedBatch(
    new T.BoxGeometry(1,1,1),
    glowMat(0xfff5d4,.88),
    dashItems
  ))

  // Two colossal parked Starlight Airliners right outside the West panoramic glass!
  buildMacroJet(vista,-78,7.4,-38,PI*.16,1.0)
  buildMacroJet(vista,-82,7.4,-192,-PI*.12,1.08)

  // One LIVE dynamic takeoff airliner streaking down the outer runway & climbing into the starry night!
  const takeoffJet=buildMacroJet(vista,-168,7.4,130,PI,.92)

  // East exterior control tower & service lights (balances the East panoramic glass!)
  const eastAtc=G(vista,96,0,-160)
  FD(eastAtc,0x33476b,0,28,0,5.2,56)
  FD(eastAtc,0x48628f,0,58,0,10.5,6.5)
  FD(eastAtc,glowMat(0x7ef2ff,.85),0,58,0,9.2,3.4)
  O(eastAtc,glowMat(0xff4d6d),0,67,0,1.2).castShadow=false

  // 4) Iconic Massive North Arrival Board Landmark (Visible from 300m away at Zone 1 spawn!)
  const boardTex=paintRect(1024,384,c=>{
    c.fillStyle='#0d1b36';c.fillRect(0,0,1024,384)
    c.strokeStyle='#ffd875';c.lineWidth=14;c.strokeRect(12,12,1000,360)
    c.fillStyle='#ffe28a';c.font='bold 64px monospace';c.textAlign='center'
    c.fillText('PEK · 北京首都国际机场 T3',512,102)
    c.fillStyle='#7af7cf';c.font='bold 56px sans-serif'
    c.fillText('✈️ SYD 悉尼 → PEK 北京  已落地',512,205)
    c.fillStyle='#ff9cb4';c.font='bold 40px sans-serif'
    c.fillText('♥ 贵宾毛绒行李：布布（高空塔顶等待团圆）',512,304)
  })
  const giantBoard=new T.Mesh(
    new T.PlaneGeometry(34,12.8),
    new T.MeshBasicMaterial({map:boardTex,fog:false})
  )
  giantBoard.position.set(0,30.5,-286)
  vista.add(giantBoard)
  // Permanent Beacon Ring crowning the far Baggage Tower so players always see their North Star!
  const towerBeaconRing=new T.Mesh(
    new T.TorusGeometry(9.5,.38,8,36),
    glowMat(0xffe194,.82)
  )
  towerBeaconRing.rotation.x=PI/2
  towerBeaconRing.position.set(0,22.5,-272.5)
  vista.add(towerBeaconRing)

  // Shared Floor Tile Texture
  const floorTex=paintRect(512,512,c=>{
    c.fillStyle='#dce6f2';c.fillRect(0,0,512,512)
    c.strokeStyle='#b8c9de';c.lineWidth=4
    for(let i=0;i<=8;i++){
      c.beginPath();c.moveTo(i*64,0);c.lineTo(i*64,512);c.stroke()
      c.beginPath();c.moveTo(0,i*64);c.lineTo(512,i*64);c.stroke()
    }
    c.fillStyle='rgba(255,220,145,0.16)';c.fillRect(0,220,512,72)
  })
  floorTex.wrapS=floorTex.wrapT=T.RepeatWrapping
  floorTex.repeat.set(6,6)

  const beltTex=paintRect(256,256,c=>{
    c.fillStyle='#262e3d';c.fillRect(0,0,256,256)
    c.fillStyle='#ffd454'
    for(let x=0;x<256;x+=64){
      c.beginPath();c.moveTo(x+14,40);c.lineTo(x+44,128);c.lineTo(x+14,216);c.lineTo(x+30,216);c.lineTo(x+60,128);c.lineTo(x+30,40);c.fill()
    }
  })
  beltTex.wrapS=beltTex.wrapT=T.RepeatWrapping;beltTex.repeat.set(6,1)

  const chuteBeltTex=paintRect(256,256,c=>{
    c.fillStyle='#1f2a3d';c.fillRect(0,0,256,256)
    // Bright cyan-gold forward chevrons pointing North (-Z)
    for(let y=0;y<256;y+=64){
      c.fillStyle='#6cf2ff'
      c.beginPath()
      c.moveTo(40,y+48);c.lineTo(128,y+12);c.lineTo(216,y+48)
      c.lineTo(216,y+62);c.lineTo(128,y+28);c.lineTo(40,y+62)
      c.fill()
    }
    c.fillStyle='#ffd875';c.fillRect(0,0,14,256);c.fillRect(242,0,14,256)
  })
  chuteBeltTex.wrapS=chuteBeltTex.wrapT=T.RepeatWrapping;chuteBeltTex.repeat.set(1,12)

  // Helper to register hooks cleanly per zone
  function addZoneHook(parent,zoneHooks,id,x,y,z,kind,label,radius=11.5){
    const node=G(parent,x,y,z)
    O(node,glowMat(0x9cf0ff),0,0,0,.3).castShadow=false
    const ring=new T.Mesh(new T.TorusGeometry(.6,.085,8,24),glowMat(0xfff1a8,.95))
    node.add(ring)
    const hk={id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius}
    zoneHooks.push(hk)
    hooks.push(hk)
    return hk
  }

  // =========================================================================
  // ZONE 1: ARRIVAL HALL & 3-HERO CUSTOMS GATE (Z: +36 -> -18, 54m long)
  // =========================================================================
  const z1Group=G(scene)
  const z1Solids=[],z1Hooks=[],z1Conveyors=[]
  const z1Solid=(x,z,w,d,h,low=0,tag='')=>{const b=makeBox(x,z,w,d,h,low,tag);z1Solids.push(b);return b}

  // Arrival Hall Floor (62 x 58 covering z: +38 -> -20)
  const z1FloorMat=new T.MeshStandardMaterial({map:floorTex.clone(),roughness:.42})
  z1FloorMat.map.repeat.set(6,6)
  FB(z1Group,z1FloorMat,0,-.2,9,62,.4,58)
  // Warm golden carpet guide runner pointing North!
  FB(z1Group,0xd99e4e,0,.02,14,5.6,.04,36)

  // Moving Arrival Baggage Carousel Belt (x: -13 -> +11, z: 17.5)
  B(z1Group,new T.MeshStandardMaterial({map:beltTex,roughness:.75}),-1.0,.36,17.5,24,.72,3.6,.08)
  z1Solid(-1.0,17.5,24,3.6,.72,0,'belt1')
  const belt1={minX:-13,maxX:11,minZ:15.7,maxZ:19.3,y:.72,vx:3.6,vz:0}
  z1Conveyors.push(belt1);allConveyors.push(belt1)
  const beltBags=[0xe85a6f,0x4cb8b0,0xf5be4f].map((col,i)=>makeSuitcase(z1Group,-10+i*8,1.28,17.5,col))

  // Customs Panoramic Glass Partition (z = 3.5) with Center Blast Gate (x ∈ [-5.5, +5.5])
  const partitionGlassMat=new T.MeshStandardMaterial({color:0xa8e8ff,transparent:true,opacity:.18,roughness:.1})
  const steelFrameMat=new T.MeshStandardMaterial({color:0x3f567d,roughness:.35,metalness:.45})
  for(const side of [-1,1]){
    const cx=side*18.0
    FB(z1Group,steelFrameMat,cx,.75,3.5,25,1.5,.85)
    FB(z1Group,steelFrameMat,cx,6.75,3.5,25,.5,.85)
    FB(z1Group,partitionGlassMat,cx,4.0,3.5,24.6,5.0,.2)
    for(let mx=6.2;mx<=29.5;mx+=4.6){
      FB(z1Group,steelFrameMat,side*mx,3.8,3.5,.38,6.0,.7)
    }
  }
  z1Solid(-18.0,3.5,25,.9,9.5)
  z1Solid(18.0,3.5,25,.9,9.5)

  // Overhead Customs Gate Sign
  const gateSignTex=paintRect(512,128,c=>{
    c.fillStyle='#142342';c.fillRect(0,0,512,128)
    c.strokeStyle='#ffd875';c.lineWidth=8;c.strokeRect(6,6,500,116)
    c.fillStyle='#ffe594';c.font='bold 33px sans-serif';c.textAlign='center'
    c.fillText('🛃 海关分拣总闸 · CUSTOMS',256,78)
  })
  const gateSign=new T.Mesh(new T.PlaneGeometry(10.6,2.2),new T.MeshBasicMaterial({map:gateSignTex}))
  gateSign.position.set(0,8.7,3.98);z1Group.add(gateSign)

  const customsGate=G(z1Group,0,3.2,3.5)
  B(customsGate,0xd6485b,0,0,0,11.0,6.4,.7,.14)
  FB(customsGate,0xffe194,0,0,.38,9.4,.38,.08)
  FB(customsGate,0xffe194,0,1.6,.38,9.4,.22,.08)
  FB(customsGate,0xffe194,0,-1.6,.38,9.4,.22,.08)
  const customsBlocker=z1Solid(0,3.5,11.2,1.1,7.8,0,'customsGate')

  // Co-op 1A: Heavy Floor Plate (-9.5, 0, 9.5) & Movable Lobby Heavy Crate (-16.5, 0, 17.0)
  FD(z1Group,0x6e4e35,-9.5,.12,9.5,1.85,.24)
  const coopPlate=FD(z1Group,0xffbe48,-9.5,.38,9.5,1.55,.28)
  const plateSignTex=paintRect(256,128,c=>{
    c.fillStyle='#241a38';c.fillRect(0,0,256,128)
    c.strokeStyle='#ffbe48';c.lineWidth=8;c.strokeRect(6,6,244,116)
    c.fillStyle='#ffe28a';c.font='bold 34px sans-serif';c.textAlign='center'
    c.fillText('⚖️ 重型踏板',128,54)
    c.fillStyle='#fff6dc';c.font='bold 24px sans-serif'
    c.fillText('熊哥哥 / 重箱压住',128,98)
  })
  const plateSign=new T.Mesh(new T.PlaneGeometry(2.6,1.3),new T.MeshBasicMaterial({map:plateSignTex}))
  plateSign.position.set(-9.5,2.2,6.2);z1Group.add(plateSign)
  const plateCableMat=new T.MeshStandardMaterial({color:0xff6680,emissive:0xc92a48,emissiveIntensity:.85})
  FB(z1Group,plateCableMat,-13.5,.06,9.5,8.0,.12,.24)
  FB(z1Group,plateCableMat,-17.5,.06,7.0,.24,.12,5.2)

  const lobbyCrate=G(scene,-16.5,0,17.0) // Stays in root scene so Bear Brother can carry freely!
  B(lobbyCrate,0xd98a3b,0,.75,0,1.65,1.5,1.65,.16)
  FB(lobbyCrate,0xfff2c9,0,.75,0,1.72,.2,1.72)

  // Co-op 1B: Pink Bunny Vent Platform (-17.5, y=3.85, z=6.2) -> Glass Control Booth (-17.5, 0.55, -0.6)
  B(z1Group,0xff9eb8,-17.5,3.6,6.2,3.6,.5,3.6,.12)
  z1Solid(-17.5,6.2,3.6,3.6,3.88,3.3,'bunnyVentLedge')
  const ventArch=new T.Mesh(new T.TorusGeometry(1.15,.18,8,20),glowMat(0xff9eb8,.92))
  ventArch.position.set(-17.5,5.1,4.3);z1Group.add(ventArch)
  const ventShutter=FD(z1Group,0xd6485b,-17.5,5.1,4.25,1.05,.18)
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
  bunnySign.position.set(-17.5,7.05,4.3);z1Group.add(bunnySign)

  // Glass Control Booth (-21.5..-13.5, z: -4.5..+3.3)
  B(z1Group,0xd9e8f5,-17.5,.25,-.6,8.0,.5,7.8,.1)
  z1Solid(-17.5,-.6,8.0,7.8,.55)
  const boothGlassMat=new T.MeshStandardMaterial({color:0x9cecff,transparent:true,opacity:.26,roughness:.12})
  FB(z1Group,boothGlassMat,-21.5,2.8,-.6,.3,5.2,7.8)
  z1Solid(-21.5,-.6,.4,8.0,6.0,0,'boothWall')
  FB(z1Group,boothGlassMat,-17.5,2.8,-4.5,8.0,5.2,.3)
  z1Solid(-17.5,-4.5,8.2,.4,6.0,0,'boothWall')
  const boothDoor=FB(z1Group,boothGlassMat,-13.5,2.8,-.6,.3,5.2,7.8)
  const boothDoorBlocker=z1Solid(-13.5,-.6,.45,8.0,6.0,0,'boothDoor')
  const boothBtn=FD(z1Group,0x49e8a8,-17.5,.75,-2.5,.9,.35)

  // Co-op 1C: Master Lever Deck (0, y=6.88, z=5.1)
  B(z1Group,0x4c6896,0,6.6,5.1,6.4,.5,3.2,.12)
  z1Solid(0,5.1,6.4,3.2,6.88,6.3,'leverDeck')
  const masterLever=G(z1Group,0,6.9,4.4)
  B(masterLever,0xffd75e,0,.6,0,.22,1.3,.22,.05)
  O(masterLever,0xd62839,0,1.35,0,.3)
  const customsHook=addZoneHook(z1Group,z1Hooks,'customs-hook',0,8.2,6.8,'swing','萌萌白帽绳荡上闸门控制台！',11.8)
  customsHook.active=false

  // West High Boarding Sign Platform (-24.2, y=5.4, z=18.5) -> Button #1 (Bunny Super Jump!)
  B(z1Group,0x314a75,-24.2,5.15,18.5,5.6,.5,4.6,.12)
  z1Solid(-24.2,18.5,5.6,4.6,5.42,4.85)
  // East Duty-Free Toy Counter (22.8, y=2.95, z=18.0) -> Button #2 (Bear Brother Crate-Step!)
  B(z1Group,0xf5b87a,22.8,1.48,18.0,5.8,2.95,5.4,.18)
  FB(z1Group,0xff6b82,22.8,2.92,18.0,6.0,.2,5.6)
  B(z1Group,0xfff6e0,21.4,3.45,19.7,.9,.9,.9,.08)
  B(z1Group,0x6bd8ff,24.2,3.35,19.5,.7,.7,.7,.08)
  z1Solid(22.8,18.0,5.8,5.4,2.98)

  // Playful Electronic Luggage Scale (11.5, 0, 22.0)
  const scaleGroup=G(z1Group,11.5,0,22.0)
  B(scaleGroup,0x344668,0,.15,0,2.2,.3,2.2,.08)
  FB(scaleGroup,0x78e6ff,0,.32,0,1.65,.06,1.65)
  FB(scaleGroup,0x25324d,0,1.1,-1.05,.22,1.8,.22)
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

  // Overhead Directional Sign pointing into Chute A once past Customs Gate!
  const chuteSignTex=paintRect(512,128,c=>{
    c.fillStyle='#10223e';c.fillRect(0,0,512,128)
    c.strokeStyle='#6cf2ff';c.lineWidth=8;c.strokeRect(6,6,500,116)
    c.fillStyle='#7ef2ff';c.font='bold 29px sans-serif';c.textAlign='center'
    c.fillText('⚡ 高速行李滑道 · EXPRESS CHUTE →',256,76)
  })
  const chuteSign=new T.Mesh(new T.PlaneGeometry(12.2,2.4),new T.MeshBasicMaterial({map:chuteSignTex}))
  chuteSign.position.set(0,7.6,-15.5);z1Group.add(chuteSign)

  // Polaroid #1 inside Glass Control Booth
  const boothPhoto=makePolaroid3D(z1Group,-19.8,1.4,-3.2,makePostcardTexture('pek-t3'),.5)

  // =========================================================================
  // TRANSITION A: 60m TWIN HIGH-SPEED BAGGAGE CONVEYOR CHUTE (Z: -18 -> -78)
  // =========================================================================
  const chuteGroup=G(scene)
  const chuteSolids=[],chuteConveyors=[]
  const chuteSolid=(x,z,w,d,h,low=0,tag='')=>{const b=makeBox(x,z,w,d,h,low,tag);chuteSolids.push(b);return b}

  const chuteFloorMat=new T.MeshStandardMaterial({map:floorTex.clone(),roughness:.45,color:0xc9d9ec})
  chuteFloorMat.map.repeat.set(6,6)
  FB(chuteGroup,chuteFloorMat,0,-.2,-48,62,.4,62)

  // Twin Express Conveyor Belts pushing North at thrilling vz = -11.5!
  const chuteBeltMat=new T.MeshStandardMaterial({map:chuteBeltTex,roughness:.58})
  for(const bx of [-4.4,4.4]){
    B(chuteGroup,chuteBeltMat,bx,.36,-48,6.2,.72,60,.08)
    chuteSolid(bx,-48,6.2,60,.72,0,'belt1')
    const cv={minX:bx-3.1,maxX:bx+3.1,minZ:-78,maxZ:-18,y:.72,vx:0,vz:-11.5}
    chuteConveyors.push(cv);allConveyors.push(cv)
  }
  // Central Glowing Divider Rail between twin belts
  FB(chuteGroup,0x33496b,0,.55,-48,1.1,1.1,59)
  FB(chuteGroup,glowMat(0xffd875,.85),0,1.12,-48,.35,.12,59)
  chuteSolid(0,-48,1.1,59,1.12)

  // Elevated West & East Maintenance Walkways (safe scenic stroll + jet viewing!)
  for(const side of [-1,1]){
    const wx=side*13.2
    FB(chuteGroup,0x49628a,wx,.8,-48,4.6,1.6,55)
    chuteSolid(wx,-48,4.6,55,1.62)
    // Entry & exit step ramps (y=0.8) so heroes step up effortlessly
    FB(chuteGroup,0x5a76a3,wx,.4,-19.2,4.6,.8,2.6)
    chuteSolid(wx,-19.2,4.6,2.6,.82,0,'eastStair')
    FB(chuteGroup,0x5a76a3,wx,.4,-76.8,4.6,.8,2.6)
    chuteSolid(wx,-76.8,4.6,2.6,.82,0,'eastStair')
  }

  // 5 Glowing Neon Security Scanner Archways along the 60m Chute (speed lines!)
  const archGlowMat=glowMat(0x69e8ff,.85)
  for(let i=0;i<5;i++){
    const sz=-24-i*12
    FB(chuteGroup,0x2b3e5e,-9.6,3.4,sz,.65,6.8,.65)
    FB(chuteGroup,0x2b3e5e,9.6,3.4,sz,.65,6.8,.65)
    FB(chuteGroup,0x2b3e5e,0,6.8,sz,19.8,.65,.65)
    FB(chuteGroup,archGlowMat,0,6.42,sz,18.2,.18,.18)
  }

  // 6 Animated Giant Colorful Suitcases gliding down the twin express belts (fun jump obstacles!)
  const chuteBags=[0xe85a6f,0xf5be4f,0x4cb8b0,0x9b72f2,0xff825c,0x52d68a].map((col,i)=>{
    const lane=i%2===0?-4.4:4.4
    const bag=makeSuitcase(chuteGroup,lane,1.38,-22-i*9,col,2.1,1.3,1.5)
    return {mesh:bag,lane,offset:i*10}
  })

  // =========================================================================
  // ZONE 2: MULTI-TIER SORTING CANYON & PAPER AIRPLANE LAUNCH DECK (Z: -78 -> -156)
  // =========================================================================
  const z2Group=G(scene)
  const z2Solids=[],z2Hooks=[],z2Conveyors=[]
  const z2Solid=(x,z,w,d,h,low=0,tag='')=>{const b=makeBox(x,z,w,d,h,low,tag);z2Solids.push(b);return b}

  const z2FloorMat=new T.MeshStandardMaterial({map:floorTex.clone(),roughness:.44})
  z2FloorMat.map.repeat.set(6,8)
  FB(z2Group,z2FloorMat,0,-.2,-117,62,.4,78)

  // Two Cross-Sorting Conveyors energizing the Canyon Floor!
  const crossBeltMat=new T.MeshStandardMaterial({map:beltTex,roughness:.72})
  B(z2Group,crossBeltMat,2.0,.36,-90,22,.72,3.4,.08)
  z2Solid(2.0,-90,22,3.4,.72,0,'belt1')
  const sb1={minX:-9,maxX:13,minZ:-91.7,maxZ:-88.3,y:.72,vx:4.0,vz:0}
  z2Conveyors.push(sb1);allConveyors.push(sb1)

  B(z2Group,crossBeltMat,0,.36,-116,22,.72,3.4,.08)
  z2Solid(0,-116,22,3.4,.72,0,'belt1')
  const sb2={minX:-11,maxX:11,minZ:-117.7,maxZ:-114.3,y:.72,vx:-4.0,vz:0}
  z2Conveyors.push(sb2);allConveyors.push(sb2)

  // Extended 14m X-Ray Scanner Low Tunnel (-13.5, z: -96 -> -110) — Mengmeng Plush Ball Only!
  B(z2Group,0x344666,-13.5,2.0,-103,6.2,1.65,14.0,.16)
  z2Solid(-13.5,-103,6.2,14.0,2.85,1.18,'xrayTunnel')
  for(const sx of [-16.35,-10.65]){
    FB(z2Group,0x27354d,sx,.6,-103,.55,1.2,13.8)
    z2Solid(sx,-103,.55,13.8,1.2)
  }
  for(const cz of [-96.1,-103,-109.9]){
    FB(z2Group,glowMat(0x69e2ff,.36),-13.5,.6,cz,5.1,1.15,.08)
  }
  const xraySignTex=paintRect(256,128,c=>{
    c.fillStyle='#10243d';c.fillRect(0,0,256,128)
    c.strokeStyle='#69e2ff';c.lineWidth=8;c.strokeRect(6,6,244,116)
    c.fillStyle='#8ef2ff';c.font='bold 34px sans-serif';c.textAlign='center'
    c.fillText('🔍 X 光暗道',128,54)
    c.fillStyle='#fff6dc';c.font='bold 22px sans-serif'
    c.fillText('萌萌 Shift 缩球滚入',128,96)
  })
  const xraySign=new T.Mesh(new T.PlaneGeometry(3.2,1.5),new T.MeshBasicMaterial({map:xraySignTex}))
  xraySign.position.set(-13.5,3.7,-95.8);z2Group.add(xraySign)

  // West High Ceiling Beam Gallery (2-Stage Mengmeng White Hoodie String Grapple -> Button #3!)
  B(z2Group,0x445a82,-11.0,4.35,-118.0,4.6,.5,4.6,.12)
  z2Solid(-11.0,-118.0,4.6,4.6,4.62,4.1,'beamMid')
  addZoneHook(z2Group,z2Hooks,'beam-hook-1',-11.0,6.2,-117.0,'swing','萌萌白帽绳荡上中层钢架！',12.5)

  B(z2Group,0x445a82,-18.5,7.35,-128.0,5.4,.5,5.4,.12)
  z2Solid(-18.5,-128.0,5.4,5.4,7.62,7.1,'beamHigh')
  addZoneHook(z2Group,z2Hooks,'beam-hook-2',-18.5,9.3,-127.0,'swing','萌萌白帽绳二连荡上高空横梁！',13.5)

  // East Ascending Grand Staircase -> East Terrace (y=4.8) -> Center Cantilever Paper Airplane Launch Deck (y=7.6)!
  for(let i=0;i<6;i++){
    const sy=(i+1)*.8
    B(z2Group,0x59749e,17.5,sy/2,-104-i*2.0,4.8,sy,2.05,.06)
    z2Solid(17.5,-104-i*2.0,4.8,2.05,sy,0,'eastStair')
  }
  B(z2Group,0x4a6694,17.5,2.4,-129.0,8.2,4.8,28.0,.2)
  z2Solid(17.5,-129.0,8.2,28.0,4.82,0,'eastTerrace')

  // Upper Staircase B (East Terrace y=4.8 -> Launch Deck y=7.6, flush at x=13.4 -> x=7.0)
  for(let i=0;i<4;i++){
    const sy=4.8+(i+1)*.7
    const sx=12.6-i*1.6
    B(z2Group,0x6482b5,sx,sy/2,-140.0,1.7,sy,5.0,.06)
    z2Solid(sx,-140.0,1.7,5.0,sy,0,'eastStair')
  }

  // Grand Center Cantilever Paper Airplane Launch Deck (0, y=7.6, z=-144, open vaulted underpass below!)
  B(z2Group,0x3c5887,0,7.2,-144.0,15.0,.9,15.0,.18)
  FB(z2Group,0x5072ab,0,7.66,-144.0,14.4,.14,14.4)
  z2Solid(0,-144.0,15.0,15.0,7.72,6.75,'launchDeck')
  // Four slender T3 steel corner columns leaving the center underpass & Zone 3 sightline completely open!
  for(const sx of [-6.6,6.6]){
    for(const sz of [-138.0,-150.0]){
      FB(z2Group,0x2f466b,sx,3.5,sz,1.0,7.0,1.0)
      z2Solid(sx,sz,1.1,1.1,7.0,0,'launchPier')
    }
  }
  // Glowing Launch Runway Strips pointing dead North into the 140m Abyss!
  for(const lx of [-4.6,4.6]){
    FB(z2Group,glowMat(0x7ef2ff,.9),lx,7.74,-145.5,.28,.08,11.5)
  }
  const launchSignTex=paintRect(512,128,c=>{
    c.fillStyle='#102240';c.fillRect(0,0,512,128)
    c.strokeStyle='#7ef2ff';c.lineWidth=8;c.strokeRect(6,6,500,116)
    c.fillStyle='#ffe496';c.font='bold 30px sans-serif';c.textAlign='center'
    c.fillText('✈️ 纸飞机弹射甲板 · 穿 5 环开天桥',256,76)
  })
  const launchSign=new T.Mesh(new T.PlaneGeometry(11.4,2.2),new T.MeshBasicMaterial({map:launchSignTex}))
  launchSign.position.set(0,14.6,-137.4);z2Group.add(launchSign)
  for(const sx of [-5.8,5.8]){
    FB(z2Group,0x496594,sx,11.1,-137.4,.32,7.0,.32)
  }

  // Bonus express grapple hook up to Launch Deck for Mengmeng!
  addZoneHook(z2Group,z2Hooks,'launch-hook',0,9.6,-135.5,'swing','萌萌白帽绳直飞纸飞机甲板！',13.0)

  // Sculpted Free-Flying 3D Red-and-White Paper Airplane on Launch Pad!
  const PLANE_HOME=new T.Vector3(0,8.35,-146.5)
  const plane=G(scene,PLANE_HOME.x,PLANE_HOME.y,PLANE_HOME.z)
  const pGeo=new T.BufferGeometry()
  pGeo.setAttribute('position',new T.BufferAttribute(new Float32Array([
    0,0,2.3,  -2.05,.22,-1.5,  -.22,.02,-1.25,
    0,0,2.3,  .22,.02,-1.25,   2.05,.22,-1.5,
    0,0,2.3,  -.22,.02,-1.25,  0,-.62,-1.0,
    0,0,2.3,  0,-.62,-1.0,     .22,.02,-1.25
  ]),3))
  pGeo.computeVertexNormals()
  const pMesh=new T.Mesh(pGeo,new T.MeshStandardMaterial({color:0xfff8eb,side:T.DoubleSide,roughness:.32}))
  pMesh.castShadow=true;plane.add(pMesh)
  FB(plane,0xc81f38,0,.09,.12,.28,.07,2.75)
  plane.rotation.y=PI // Nose pointing dramatically North toward the Tower!

  // 5 Colossal Sky Radar Rings spanning the 250m T3 Concourse Canyon!
  const radarSpecs=[
    [0.0,   12.8, -174.0], // 1: Launch straight out over the Sorting Abyss!
    [-16.5, 16.2, -204.0], // 2: Skim the West panoramic glass beside the 95m Starlight Airliner!
    [15.5,  20.0, -226.0], // 3: Sweeping East bank climbing high beneath T3 steel arches!
    [0.0,   23.5, -186.0], // 4: High vault loop overlooking 200m of illuminated terminal!
    [0.0,   19.2, -242.0]  // 5: Final Golden Ring directly in front of the Baggage Tower!
  ]
  const radarRings=radarSpecs.map(([rx,ry,rz],i)=>{
    const node=G(scene,rx,ry,rz)
    const isFinal=i===radarSpecs.length-1
    const mat=glowMat(isFinal?0xffe06b:0x6bf2ff,.94)
    const torus=new T.Mesh(new T.TorusGeometry(3.2,.24,10,36),mat)
    node.add(torus)
    const inner=new T.Mesh(new T.TorusGeometry(2.55,.08,6,28),glowMat(0xffffff,.65))
    node.add(inner)
    return {id:i,pos:new T.Vector3(rx,ry,rz),node,torus,mat,passed:false}
  })

  // =========================================================================
  // ZONE 3: SOARING SKYBRIDGE ESCALATOR & 200m LOOKBACK OVERLOOK (Z: -156 -> -234)
  // =========================================================================
  const z3Group=G(scene)
  const z3Solids=[],z3Conveyors=[]
  const z3Solid=(x,z,w,d,h,low=0,tag='')=>{const b=makeBox(x,z,w,d,h,low,tag);z3Solids.push(b);return b}

  // Dramatic Deep Illuminated Baggage Sorting Abyss Floor far below (y = -11, visual only!)
  FB(z3Group,0x0c1529,0,-11.5,-195,62,.5,84)
  for(let az=-164;az>=-228;az-=16){
    FB(z3Group,glowMat(0x2d588a,.55),0,-11.1,az,52,.15,.4)
  }

  // Zone 2 Floor -> Zone 3 South Landing Deck Steps (z: -152 -> -156, y: 0 -> 2.0)
  for(let i=0;i<3;i++){
    const sy=(i+1)*.67
    B(z3Group,0x59749e,0,sy/2,-153.2-i*1.2,8.4,sy,1.25,.06)
    z3Solid(0,-153.2-i*1.2,8.4,1.25,sy,0,'eastStair')
  }

  // Zone 3 South Landing Deck / Paper Airplane Airstrip (0, y=2.0, z: -156 -> -168)
  B(z3Group,0x37507a,0,1.0,-162,22,2.0,12,.18)
  FB(z3Group,0x5575a8,0,2.02,-162,21.2,.12,11.2)
  z3Solid(0,-162,22,12,2.08,0,'z3Landing')
  // Glowing "H" / Paper Airplane Landing Pad Marker on Zone 3 Deck
  const padRing=new T.Mesh(new T.RingGeometry(2.6,3.2,32),glowMat(0x7af2d8,.85))
  padRing.rotation.x=-PI/2;padRing.position.set(0,2.1,-162);z3Group.add(padRing)

  // Safety Gate at north rim of Zone 3 Landing Deck (blocks abyss until Skybridge activates!)
  const abyssGate=FB(z3Group,glowMat(0xff6b88,.55),0,3.1,-167.8,21.4,2.2,.25)
  const abyssBlocker=z3Solid(0,-167.8,21.6,1.0,6.0,2.0,'abyssGuard')

  // Powered Two-Flight Skybridge Escalator + Midpoint 200m Lookback Overlook!
  const skybridgeGroup=G(z3Group)
  const skybridgeSolids=[]
  const skybridgeConveyors=[]

  // Flight 1: z = -168 -> -196 (14 glowing steps, y = 2.5 -> 9.0)
  for(let i=0;i<14;i++){
    const sy=2.0+(i+1)*.5
    const sz=-169.0-i*2.0
    FB(skybridgeGroup,0x67e8d0,0,sy-.2,sz,6.6,.4,2.1)
    for(const s of [-1,1]){
      FB(skybridgeGroup,glowMat(0xffe194,.82),s*3.25,sy+.55,sz,.16,.9,2.1)
    }
    const sb=z3Solid(0,sz,6.6,2.1,sy,sy-.5,'skybridge')
    sb.min.y=999;sb.max.y=999
    skybridgeSolids.push({box:sb,y:sy})
  }
  const esc1={minX:-3.2,maxX:3.2,minZ:-196,maxZ:-168,y:-999,vx:0,vz:-4.0,activeYRange:[2.0,9.4]}
  skybridgeConveyors.push(esc1);z3Conveyors.push(esc1);allConveyors.push(esc1)

  // Midpoint 200m Panoramic Lookback Overlook (0, y=9.0, z: -196 -> -208, 14m wide x 12m deep!)
  B(skybridgeGroup,0x38527d,0,8.6,-202,14.4,.8,12.0,.16)
  FB(skybridgeGroup,glowMat(0xffe194,.9),0,9.02,-202,13.6,.08,11.2)
  const overlookBox=z3Solid(0,-202,14.4,12.0,9.06,8.2,'skybridge')
  overlookBox.min.y=999;overlookBox.max.y=999
  skybridgeSolids.push({box:overlookBox,y:9.06})
  // Glass safety side railings on Overlook
  for(const s of [-1,1]){
    FB(skybridgeGroup,partitionGlassMat,s*7.1,10.2,-202,.2,2.2,11.8)
    const railB=z3Solid(s*7.1,-202,.4,12.0,12.0,9.0,'overlookRail')
    railB.min.y=999;railB.max.y=999
    skybridgeSolids.push({box:railB,y:12.0,lowY:9.0})
  }
  // Heartwarming Lookback Sign facing North (and another facing South when you turn around!)
  const lookSignTex=paintRect(512,128,c=>{
    c.fillStyle='#142246';c.fillRect(0,0,512,128)
    c.strokeStyle='#ffe194';c.lineWidth=8;c.strokeRect(6,6,500,116)
    c.fillStyle='#ffe8a3';c.font='bold 34px sans-serif';c.textAlign='center'
    c.fillText('🔭 观景廊桥 · 拖动视角回头看看！',256,56)
    c.fillStyle='#8ef2ff';c.font='bold 24px sans-serif'
    c.fillText('你们已经跨越了 200 米灯火通明的 T3 航站楼！',256,98)
  })
  const lookSign=new T.Mesh(new T.PlaneGeometry(7.6,1.9),new T.MeshBasicMaterial({map:lookSignTex,side:T.DoubleSide}))
  lookSign.position.set(5.4,10.6,-202);lookSign.rotation.y=-PI/2.6
  skybridgeGroup.add(lookSign)

  // Flight 2: z = -208 -> -234 (13 glowing steps, y = 9.54 -> 16.0)
  for(let i=0;i<13;i++){
    const sy=9.0+(i+1)*(7.0/13)
    const sz=-209.0-i*2.0
    FB(skybridgeGroup,0x7af2d8,0,sy-.2,sz,6.6,.4,2.1)
    for(const s of [-1,1]){
      FB(skybridgeGroup,glowMat(0xffb4c8,.85),s*3.25,sy+.55,sz,.16,.9,2.1)
    }
    const sb=z3Solid(0,sz,6.6,2.1,sy,sy-.55,'skybridge')
    sb.min.y=999;sb.max.y=999
    skybridgeSolids.push({box:sb,y:sy})
  }
  const esc2={minX:-3.2,maxX:3.2,minZ:-234,maxZ:-208,y:-999,vx:0,vz:-4.0,activeYRange:[9.0,16.4]}
  skybridgeConveyors.push(esc2);z3Conveyors.push(esc2);allConveyors.push(esc2)
  skybridgeGroup.visible=false

  // =========================================================================
  // ZONE 4: HIGH BAGGAGE SORTING TOWER ARENA (Z: -234 -> -286, y = 16.0!)
  // 270° Panoramic Glass Top + Clockwork Guard Boss + First 3D Reunion with Bubu!
  // =========================================================================
  const z4Group=G(scene)
  const z4Solids=[],z4Hooks=[]
  const z4Solid=(x,z,w,d,h,low=0,tag='')=>{const b=makeBox(x,z,w,d,h,low,tag);z4Solids.push(b);return b}

  // Towering Structural Pedestal rising from the Abyss all the way to Y = 16.0!
  B(z4Group,0x2c3f63,0,2.0,-256,31.0,28.0,44.0,.32)
  FB(z4Group,0x49618f,0,16.02,-256,30.2,.2,43.2)
  z4Solid(0,-256,31.0,44.0,16.12,-12,'bossArena')

  // Glowing Golden Arena Ring Inlay on Tower Floor
  const arenaInlay=new T.Mesh(new T.RingGeometry(9.6,10.3,48),glowMat(0xffd875,.55))
  arenaInlay.rotation.x=-PI/2;arenaInlay.position.set(0,16.15,-256.5)
  z4Group.add(arenaInlay)

  // 270° Low Panoramic Safety Railings around Tower Deck (keeps players & crates safely on Tower!)
  for(const s of [-1,1]){
    FB(z4Group,partitionGlassMat,s*15.2,17.2,-256,.25,2.2,43.4)
    FB(z4Group,0xffd875,s*15.2,18.3,-256,.32,.18,43.6)
    z4Solid(s*15.2,-256,.5,44.0,21.0,16.0,'towerRail')
    // South flanking railings leaving Escalator Entrance open (x ∈ [-4.2, +4.2])
    FB(z4Group,partitionGlassMat,s*9.8,17.2,-234.2,10.8,2.2,.25)
    FB(z4Group,0xffd875,s*9.8,18.3,-234.2,11.0,.18,.32)
    z4Solid(s*9.8,-234.2,11.0,.5,21.0,16.0,'towerRail')
  }
  // North panoramic glass backdrop rail
  FB(z4Group,partitionGlassMat,0,17.2,-277.8,30.6,2.2,.25)
  FB(z4Group,0xffd875,0,18.3,-277.8,30.8,.18,.32)
  z4Solid(0,-277.8,31.0,.5,21.0,16.0,'towerRail')

  // Glowing Glass Customs Showcase holding BUBU at North Crown of Tower! (0, 16.12, -272.5)
  const showcase=G(z4Group,0,16.12,-272.5)
  const glassDome=new T.Mesh(
    new T.CylinderGeometry(2.2,2.2,3.8,24),
    new T.MeshStandardMaterial({color:0x94ecff,transparent:true,opacity:.32,roughness:.1})
  )
  glassDome.position.y=1.9;showcase.add(glassDome)
  FD(showcase,0xffd86b,0,.14,0,2.35,.28)
  FD(showcase,0xffd86b,0,3.82,0,2.35,.28)

  // Giant Clockwork Baggage Guard Boss at Tower Center! (0, 16.12, -256.5)
  const guard=buildBaggageGuard(z4Group,0,16.12,-256.5)
  const guardHook=addZoneHook(z4Group,z4Hooks,'guard-tie',0,18.5,-256.5,'boss','萌萌白帽绳把发条守卫手臂扎成蝴蝶结！',13.0)
  guardHook.active=false

  // Throwable Heavy Yellow Boss Baggage Crate on Tower Floor (stays in root scene for smooth carry/throw)
  const bossCrate=G(scene,-8.5,16.12,-246.5)
  B(bossCrate,0xffbe42,0,.7,0,1.55,1.42,1.55,.16)
  FB(bossCrate,0xc81f38,0,.7,0,1.62,.24,1.62)

  // Polaroid #2 at Back-Right of High Baggage Tower!
  const towerPhoto=makePolaroid3D(z4Group,12.5,17.15,-273.5,makePostcardTexture('airport-reunion'),-.45)

  // ===== 6 HIDDEN RED-RIBBON BUTTONS SPREAD ACROSS THE 340m CONCOURSE! =====
  const btnSpecs=[
    {id:0,x:-13.5,y:.62,  z:-103.0,label:'X 光安检机长暗道里的红丝带纽扣（萌萌缩球！）'},
    {id:1,x:-24.2,y:6.3,  z:18.5,  label:'到达大厅西侧高空登机牌顶上的纽扣（小兔超高跳！）'},
    {id:2,x:22.8, y:3.82, z:18.0,  label:'到达大厅东侧免税玩具柜顶的纽扣（熊哥哥搬箱垫脚！）'},
    {id:3,x:-18.5,y:8.65, z:-128.0,label:'分拣峡谷西侧高空横梁上的纽扣（萌萌白帽绳二连荡！）'},
    {id:4,x:-12.0,y:22.5, z:-138.0,label:'T3 航站楼钢拱高空的纸飞机彩蛋纽扣（开纸飞机摘！）'},
    {id:5,x:-12.5,y:17.0, z:-273.5,label:'高空行李塔顶背面的红丝带纽扣'}
  ]
  for(const sp of btnSpecs){
    const mesh=makeButtonToken(scene,sp.x,sp.y,sp.z)
    buttons.push({...sp,baseY:sp.y,mesh,collected:false})
  }

  // ===== REGISTER ALL 5 ORDERED ZONES WITH STREAMING MANAGER =====
  stream.register({
    id:'arrival',label:'第一区 · 到达大厅与海关总闸',
    zMin:-18,zMax:40,group:z1Group,solids:z1Solids,hooks:z1Hooks,conveyors:z1Conveyors,
    update(t){
      beltBags.forEach((b,i)=>{b.position.x=-12+((t*3.5+i*8)%23)})
    }
  })
  stream.register({
    id:'chute',label:'衔接段 · 极速行李传送滑道',
    zMin:-78,zMax:-18,group:chuteGroup,solids:chuteSolids,hooks:[],conveyors:chuteConveyors,
    update(t,dt){
      chuteBeltTex.offset.y-=dt*2.4
      chuteBags.forEach(item=>{
        const prog=(t*11.5+item.offset)%60
        item.mesh.position.set(item.lane,1.38,-18-prog)
      })
    }
  })
  stream.register({
    id:'canyon',label:'第二区 · 立体分拣峡谷与起飞甲板',
    zMin:-156,zMax:-78,group:z2Group,solids:z2Solids,hooks:z2Hooks,conveyors:z2Conveyors
  })
  stream.register({
    id:'skybridge',label:'第三区 · 悬空通天廊桥与观景台',
    zMin:-234,zMax:-156,group:z3Group,solids:z3Solids,hooks:[],conveyors:z3Conveyors,
    alwaysVisible:true // Keep soaring bridge silhouette visible when flying & looking back!
  })
  stream.register({
    id:'tower',label:'第四区 · 高空行李分拣塔顶',
    zMin:-295,zMax:-234,group:z4Group,solids:z4Solids,hooks:z4Hooks,conveyors:[],
    alwaysVisible:true // Keep North Star Tower Landmark permanently visible from Zone 1!
  })

  let gateProg=0,waveR=0,waveTimer=0

  function unlockSkybridge(){
    skybridgeGroup.visible=true
    abyssGate.visible=false
    abyssBlocker.min.set(999,999,999);abyssBlocker.max.set(999,999,999)
    for(const item of skybridgeSolids){
      item.box.min.y=item.lowY!==undefined?item.lowY:item.y-.55
      item.box.max.y=item.y
    }
  }

  return {
    scene,stream,shadowFollower,atmosphere,
    solids:allSolids,hooks,buttons,conveyors:allConveyors,
    PLANE_HOME,chuteBags,
    customsGate,customsBlocker,coopPlate,lobbyCrate,boothBtn,masterLever,
    plane,radarRings,skybridgeGroup,showcase,glassDome,guard,bossCrate,
    boothPhoto,towerPhoto,unlockSkybridge,
    get waveR(){return waveR},
    update(t,dt,st,focusPos,wideView=false){
      // 1) Stream Zones & Atmosphere + Dynamic Scrolling Shadow Camera!
      const focus=focusPos||new T.Vector3(0,0,26)
      beltTex.offset.x-=dt*.9
      stream.updateFocus(focus,t,dt,st,{wideView})
      atmosphere.apply(focus.z)
      shadowFollower.update(focus,dt)

      // 2) Permanent Vista Animations (Takeoff Starlight Jet & Beacon Ring!)
      const jetPhase=(t*26)%680
      const jetZ=160-jetPhase
      let jetY=7.4,jetPitch=0
      if(jetZ<-180){
        const climb=(-180-jetZ)
        jetY=7.4+climb*.34
        jetPitch=.24
      }
      takeoffJet.position.set(-168,jetY,jetZ)
      takeoffJet.rotation.set(jetPitch,PI,0)
      towerBeaconRing.rotation.z=t*.6

      // 3) Co-op Plate & Vent Shutter
      coopPlate.position.y=T.MathUtils.damp(coopPlate.position.y,st.platePressed?.18:.38,9,dt)
      ventShutter.position.y=T.MathUtils.damp(ventShutter.position.y,st.platePressed?7.2:5.1,8,dt)
      plateCableMat.color.set(st.platePressed?0x49f0a4:0xff6680)
      plateCableMat.emissive.set(st.platePressed?0x18a866:0xc92a48)

      // 4) Customs Gate & Glass Booth Door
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

      // 5) 5 Sky Radar Rings
      for(const r of radarRings){
        r.node.visible=!r.passed
        if(!r.passed){
          r.torus.rotation.y=t*1.5+r.id
          r.torus.scale.setScalar(1+.06*sin(t*4+r.id))
        }
      }

      // 6) Showcase & Clockwork Baggage Guard Boss (at Y=16.12, Z=-256.5)
      glassDome.visible=!st.bossDefeated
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
        if(st.guardState==='patrol'&&st.skybridgeOpen&&focus.z<-220){
          waveTimer+=dt
          if(waveTimer>4.2){waveTimer=0;waveR=1.8}
          if(waveR>0){
            waveR+=dt*6.2
            guard.waveRing.scale.setScalar(waveR/2.0)
            guard.waveRing.material.opacity=max(0,.88*(1-waveR/13.5))
            if(waveR>13.5)waveR=0
          }
        }else{
          waveR=0;guard.waveRing.material.opacity=0
        }
      }

      guardHook.active=(st.guardState==='tie'&&!st.bossDefeated)

      boothPhoto.visible=!st.photoBooth
      towerPhoto.visible=!st.photoTower
      if(boothPhoto.visible)boothPhoto.rotation.y=.5+sin(t*1.5)*.14
      if(towerPhoto.visible)towerPhoto.rotation.y=-.45+sin(t*1.5)*.14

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
