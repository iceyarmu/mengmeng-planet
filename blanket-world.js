import * as T from 'three'
import {group as G,box as B,ball as O,disc as D,paint} from './art.js'

const {sin,cos,abs,PI,max,min,hypot}=Math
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

export function buildBlanketWorld(scene){
  const solids=[]        // static AABB solids: {min,max,tag}
  const pillows=[]       // bouncy pillows with squash animation
  const tunnelGates=[]   // low-clearance arches: {x,z,w,d,clearance,mesh,phase,baseY}
  const hooks=[]         // grapple points: {id,pos,node,ring,active,kind,label,radius}
  const updrafts=[]      // upward air columns: {x,z,r,minY,maxY,force,particles}
  const clouds=[]        // floating clouds: {x,y,z,w,d,baseY,amp,speed,phase,node}
  const bubblePads=[]    // fragile bubble platforms in zone 10
  const anchors=[]       // 3 nightmare anchor bubbles tethered to center
  const patrollers=[]    // 2 gentle nightmare orbs patrolling arena
  const starfires=[]     // 3 collectible dream starfires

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
  scene.background=new T.Color(0x1f1c3d)
  scene.fog=new T.FogExp2(0x231e45,.0115)

  const hemi=new T.HemisphereLight(0xd9d4ff,0xffc7b5,1.35)
  scene.add(hemi)

  const moonLight=new T.DirectionalLight(0xc2d5ff,1.65)
  moonLight.position.set(18,28,12)
  moonLight.castShadow=true
  moonLight.shadow.mapSize.set(2048,2048)
  Object.assign(moonLight.shadow.camera,{left:-30,right:30,top:28,bottom:-28,far:85})
  moonLight.shadow.normalBias=.03
  moonLight.shadow.bias=-.0002
  scene.add(moonLight)

  // Warm cozy lamp light near bed/spawn
  const lampLight=new T.PointLight(0xffcb78,95,28,1.5)
  lampLight.position.set(6.5,4.2,16.5)
  scene.add(lampLight)

  // Dream purple glow high up in the arena
  const dreamGlow=new T.PointLight(0xb288ff,110,34,1.35)
  dreamGlow.position.set(0,18,-5.5)
  scene.add(dreamGlow)

  // Warm fairy glow inside the blanket tunnel
  const tunnelLight=new T.PointLight(0xffb86c,65,20,1.55)
  tunnelLight.position.set(-3,4.8,-13.5)
  scene.add(tunnelLight)

  // ===== Bedroom Shell (48 x 44) =====
  // Warm honey wood floorboards
  for(let i=0;i<22;i++){
    const plank=B(scene,[0x7e5458,0x895c5e,0x754c54][i%3],0,-.12,i*2-21,48,.24,1.98,.01)
    plank.castShadow=false
  }
  // Bedroom walls with soft starry wallpaper
  const wallDefs=[
    [0,13,-22,48,26,0],
    [0,13,22,48,26,PI],
    [-24,13,0,44,26,PI/2],
    [24,13,0,44,26,-PI/2]
  ]
  for(const [x,y,z,w,h,ry] of wallDefs){
    const wGroup=G(scene,x,0,z)
    wGroup.rotation.y=ry
    const wall=B(wGroup,0x342f5c,0,y,-.2,w,h,.4,0)
    wall.castShadow=false
    const dado=B(wGroup,0x493f73,0,2.1,.05,w,4.2,.18,0)
    dado.castShadow=false
    B(wGroup,0xdab894,0,4.25,.12,w,.24,.26,0).castShadow=false
    B(wGroup,0xdab894,0,.22,.12,w,.44,.24,0).castShadow=false
  }

  // Dreamy Moonlit Window on the Right Wall (x = 23.65, z = 6)
  const win=G(scene,23.65,11.5,5)
  win.rotation.y=-PI/2
  const windowPanel=makePanel(win,0,0,0,15,12,c=>{
    const grad=c.createLinearGradient(0,0,0,512)
    grad.addColorStop(0,'#131540')
    grad.addColorStop(.55,'#353075')
    grad.addColorStop(1,'#8f77b8')
    c.fillStyle=grad
    c.fillRect(0,0,512,512)
    c.fillStyle='#fff6d2'
    for(let i=0;i<110;i++){
      const sx=(i*89)%512,sy=(i*i*53)%390
      c.fillRect(sx,sy,2+(i%3),2+(i%3))
    }
    c.shadowColor='#ffe6aa'
    c.shadowBlur=45
    c.fillStyle='#fff3c4'
    c.beginPath()
    c.arc(340,145,62,0,PI*2)
    c.fill()
    c.shadowBlur=0
    c.fillStyle='#242258'
    c.beginPath()
    c.arc(364,130,52,0,PI*2)
    c.fill()
    // Soft clouds across lower sky
    c.fillStyle='rgba(255,222,238,0.28)'
    for(let i=0;i<7;i++){
      c.beginPath()
      c.ellipse(50+i*75,410+sin(i*1.7)*22,74,34,0,0,PI*2)
      c.fill()
    }
  })
  // Window frame & sheer pastel curtains
  for(const fx of [-7.5,0,7.5])B(win,0xfff0d4,fx,0,.18,.34,12.2,.28).castShadow=false
  for(const fy of [-6,0,6])B(win,0xfff0d4,0,fy,.18,15.3,.34,fy<0?1.3:.28).castShadow=false
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      B(win,i%2?0x8a74bc:0xa892d6,side*(7.1+i*.46),-.8,.52,.95,13.6,.7,.3).castShadow=false
    }
  }

  // Starry ceiling fairy garland & moon mobile
  for(let i=0;i<60;i++){
    const sx=sin(i*7.3)*21,sz=cos(i*4.1)*19,sy=18+sin(i*2.7)*4.5
    const star=O(scene,glowMat(i%3===0?0xffe79b:i%3===1?0xffb5d8:0xa6f0ff),sx,sy,sz,.09+(i%3)*.04)
    star.castShadow=false
  }

  // ===== Floating Dream Dust Motes =====
  const moteCount=110
  const moteGeo=new T.BufferGeometry()
  const motePos=new Float32Array(moteCount*3)
  const moteSeed=[]
  for(let i=0;i<moteCount;i++){
    const x=(Math.random()-.5)*42
    const y=1.2+Math.random()*20
    const z=(Math.random()-.5)*38
    motePos[i*3]=x;motePos[i*3+1]=y;motePos[i*3+2]=z
    moteSeed.push({x,y,z,sp:.4+Math.random()*.9,ph:Math.random()*6.28})
  }
  moteGeo.setAttribute('position',new T.BufferAttribute(motePos,3))
  const motes=new T.Points(moteGeo,new T.PointsMaterial({
    color:0xffeec2,size:.22,transparent:true,opacity:.78,depthWrite:false
  }))
  scene.add(motes)

  // ===== SPAWN AREA: Cozy Rug & Interactive Bedroom Toys =====
  const rug=makePanel(scene,0,.02,14,18,10,c=>{
    c.fillStyle='#c46978'
    c.fillRect(0,0,512,512)
    c.strokeStyle='#ffe1ad'
    c.lineWidth=14
    c.strokeRect(22,22,468,468)
    c.strokeStyle='#f2a898'
    c.lineWidth=6
    c.strokeRect(48,48,416,416)
    c.fillStyle='#ffe8b8'
    for(let i=0;i<14;i++){
      const a=i/14*PI*2
      c.beginPath()
      c.arc(256+cos(a)*145,256+sin(a)*145,10,0,PI*2)
      c.fill()
    }
    c.fillStyle='rgba(255,236,194,0.22)'
    c.beginPath();c.arc(256,256,95,0,PI*2);c.fill()
  },0,-PI/2)
  rug.mesh.receiveShadow=true

  // 1) Bedside Nightstand & Toggleable Star Nightlight at (6.5, 0, 16.5)
  const nightstand=G(scene,6.5,0,16.5)
  B(nightstand,0xd69666,0,1.15,0,2.8,2.3,2.5,.16)
  B(nightstand,0xf4be8c,0,1.65,1.25,2.3,.85,.14,.06)
  O(nightstand,0xffeac0,0,1.65,1.4,.14)
  B(nightstand,0xf4be8c,0,.65,1.25,2.3,.85,.14,.06)
  O(nightstand,0xffeac0,0,.65,1.4,.14)
  addSolid(6.5,16.5,2.8,2.5,2.3)

  const starLamp=G(nightstand,0,2.3,0)
  D(starLamp,0xfff0cf,0,.18,0,.55,.36)
  const lampBulbMat=new T.MeshStandardMaterial({color:0xffe488,emissive:0xffad33,emissiveIntensity:1.1})
  const lampBulb=O(starLamp,lampBulbMat,0,.85,0,.56,.58,.56)
  const lampHalo=O(starLamp,glowMat(0xffe69c,.26),0,.85,0,.9)
  lampHalo.castShadow=false

  // 2) Interactive Bedside Music Box at (3.8, 0, 15.2)
  const musicBox=G(scene,3.8,0,15.2)
  B(musicBox,0xf38ca8,0,.45,0,1.5,.9,1.3,.12)
  B(musicBox,0xffe3b3,0,.92,0,1.56,.12,1.36,.06)
  const musicSpinner=G(musicBox,0,1.25,0)
  D(musicSpinner,0xffd766,0,-.15,0,.1,.45)
  O(musicSpinner,glowMat(0xfff1a8),0,.16,0,.28,.28,.12)
  B(musicSpinner,0xff9cc0,0,.16,0,.52,.1,.14,.04)
  addSolid(3.8,15.2,1.5,1.3,.98)

  // 3) Interactive Electronic Scale at (-1.2, 0, 12.2)
  const scaleGroup=G(scene,-1.2,0,12.2)
  B(scaleGroup,0xfff6e5,0,.11,0,1.8,.22,1.6,.08)
  const scaleCanvas=document.createElement('canvas')
  scaleCanvas.width=256;scaleCanvas.height=128
  const scaleCtx=scaleCanvas.getContext('2d')
  const scaleTex=new T.CanvasTexture(scaleCanvas)
  scaleTex.colorSpace=T.SRGBColorSpace
  const scaleScreen=new T.Mesh(
    new T.PlaneGeometry(1.15,.55),
    new T.MeshBasicMaterial({map:scaleTex})
  )
  scaleScreen.position.set(0,.235,-.32)
  scaleScreen.rotation.x=-PI/2
  scaleGroup.add(scaleScreen)
  let lastScaleText=''
  function setScaleDisplay(valText){
    if(valText===lastScaleText)return
    lastScaleText=valText
    scaleCtx.fillStyle='#243b4a'
    scaleCtx.fillRect(0,0,256,128)
    scaleCtx.strokeStyle='#7ee8d8'
    scaleCtx.lineWidth=6
    scaleCtx.strokeRect(6,6,244,116)
    scaleCtx.fillStyle='#a8fff0'
    scaleCtx.font='bold 54px monospace'
    scaleCtx.textAlign='center'
    scaleCtx.fillText(valText,128,82)
    scaleTex.needsUpdate=true
  }
  setScaleDisplay('0.00 kg')

  // 4) Giant Plush Slipper Easter Egg at (4.2, 0, 11.2)
  const slipper=G(scene,4.2,0,11.2)
  B(slipper,0xffa6be,0,.22,0,1.55,.44,2.8,.2)
  B(slipper,0xffc3d3,0,.62,.48,1.52,.66,1.65,.3)
  B(slipper,0xffeef4,0,.46,-.45,1.25,.14,1.3,.06)
  // Cute bunny ears on the slipper toe!
  for(const s of [-1,1]){
    O(slipper,0xffa6be,s*.42,.95,.95,.2,.26,.16)
    O(slipper,0x332230,s*.24,.78,1.32,.07)
  }
  O(slipper,0xff6a8a,0,.66,1.34,.09,.06,.06)

  // Soft Step Cushions leading to Pillow Mountains
  const stepSpecs=[
    [-6.2,11.5,2.6,1.0,2.4,0xffc394],
    [-8.4,9.9,2.8,2.0,2.6,0xa8e0d8]
  ]
  for(const [x,z,w,h,d,col] of stepSpecs){
    B(scene,col,x,h/2,z,w,h,d,.34)
    addSolid(x,z,w,d,h)
  }

  // ===== ZONE 06: PILLOW MOUNTAINS (枕头山脉) =====
  // [x, topY, z, w, h, d, color, boost, isSuper]
  const pillowSpecs=[
    [-10.5,2.4,8.0,4.6,1.2,3.8,0x7cd4cc,14.2,false],
    [-14.2,4.0,4.8,4.8,1.3,4.0,0xffa68a,18.2,true],
    [-16.4,6.6,0.9,4.8,1.3,4.2,0xb39bf2,14.8,false],
    [-14.2,7.8,-2.8,4.6,1.3,4.0,0xffd76e,19.4,true],
    [-10.2,10.2,-4.4,5.4,1.4,4.5,0xfff0cc,13.5,false],
    // Extra bedside spring pillow to get back onto Giant's Bed effortlessly if you roll off!
    [11.5,1.2,6.4,4.2,1.2,3.4,0xffb380,17.2,true]
  ]
  for(const [x,topY,z,w,h,d,color,boost,isSuper] of pillowSpecs){
    const node=G(scene,x,topY-h/2,z)
    B(node,color,0,0,0,w,h,d,.5)
    // Stitched border piping
    B(node,0xfff8e8,0,0,0,w+.06,.12,d+.06,.06).castShadow=false
    // Corner tassels
    for(const sx of [-1,1])for(const sz of [-1,1]){
      O(node,0xfff3cf,sx*(w/2-.08),0,sz*(d/2-.08),.22)
    }
    if(isSuper){
      // Golden star emblem on super bouncy feather pillows
      const emblem=makePanel(node,0,h/2+.02,0,1.7,1.7,c=>{
        c.clearRect(0,0,512,512)
        c.fillStyle='#fff6d2'
        c.beginPath()
        for(let i=0;i<10;i++){
          const r=i%2?95:210,a=i*PI/5-PI/2
          const px=256+cos(a)*r,py=256+sin(a)*r
          if(i===0)c.moveTo(px,py);else c.lineTo(px,py)
        }
        c.closePath();c.fill()
        c.strokeStyle='#f29c38';c.lineWidth=18;c.stroke()
      },0,-PI/2,true)
      emblem.mesh.castShadow=false
    }
    pillows.push({
      x,z,w,d,topY,h,boost,isSuper,node,
      squash:0,squashV:0
    })
  }

  // Soft quilted slide/steps from Summit Pillow (-10.2, 10.2, -4.4) down to Blanket Tunnel Entrance (-10.5, 2.8, -10.2)
  const downSteps=[
    [-10.4,7.4,-7.4,3.8,2.6,0xd6b8f5],
    [-10.4,4.9,-9.0,3.8,2.4,0xffc2d6]
  ]
  for(const [x,topY,z,w,d,col] of downSteps){
    B(scene,col,x,topY/2,z,w,topY,d,.32)
    addSolid(x,z,w,d,topY)
  }

  // ===== ZONE 07: BLANKET TUNNEL (被窝隧道) =====
  // Raised padded mattress deck running x ∈ [-13, +6], z ∈ [-17.5, -9.8], top y = 2.8
  B(scene,0xebd4be,-3.5,1.4,-13.6,19.4,2.8,7.8,.25)
  addSolid(-3.5,-13.6,19.4,7.8,2.8,0,'tunnelFloor')

  // Outer arched giant blanket canopy over the tunnel
  const tunnelArch=G(scene,-3.2,2.8,-13.4)
  const quiltColors=[0xe798b2,0xf4b5c6,0xd6a6e0,0xf8c8b4]
  for(let i=0;i<9;i++){
    const tx=-8.2+i*2.05
    // Back quilt wall
    B(tunnelArch,quiltColors[i%4],tx,2.2,-3.6,2.1,4.6,.7,.28)
    // Front quilt wall (with slight arch height so camera still sees inside nicely)
    B(tunnelArch,quiltColors[(i+1)%4],tx,2.2,3.4,2.1,4.6,.7,.28)
    // Roof quilt wave
    const roofY=4.45+sin(i*.9)*.22
    B(tunnelArch,quiltColors[(i+2)%4],tx,roofY,-.1,2.15,.72,7.4,.32)
    // Warm fairy bulb hanging along the tunnel ceiling
    const bulb=O(tunnelArch,glowMat(i%2?0xffe48f:0xffb8d9),tx,roofY-.55,sin(i*1.6)*1.4,.14)
    bulb.castShadow=false
  }
  // Tunnel walls solid boundaries (leave secret alcove open at x ∈ [-4.8, -1.6], z < -16)
  addSolid(-7.6,-17.1,10.0,.7,7.5,2.8)
  addSolid(1.8,-17.1,8.8,.7,7.5,2.8)
  addSolid(-3.2,-19.1,4.2,.7,7.5,2.8) // Back wall of secret photo alcove
  addSolid(-3.5,-10.0,15.5,.7,7.5,2.8) // Front wall of tunnel (entrance is on the west side x=-11.6)
  // Secret alcove floor extension
  B(scene,0xf5dfc8,-3.2,1.4,-17.8,4.0,2.8,2.2,.2)
  addSolid(-3.2,-17.8,4.0,2.2,2.8,0,'alcove')

  // Pullable Quilt Corner Curtain blocking tunnel entrance at (-10.8, 2.8, -13.4)
  const curtainGroup=G(scene,-10.8,2.8,-13.4)
  const curtainMesh=B(curtainGroup,0xf59db8,0,2.2,0,.7,4.3,6.2,.28)
  const ribbonLoop=new T.Mesh(
    new T.TorusGeometry(.42,.09,10,24),
    new T.MeshStandardMaterial({color:0xffd858,emissive:0xc97b10,emissiveIntensity:.7})
  )
  ribbonLoop.position.set(-.55,1.7,0)
  ribbonLoop.rotation.y=PI/2
  curtainGroup.add(ribbonLoop)
  const curtainSolid=addSolid(-10.8,-13.4,.9,6.2,7.2,2.8,'curtain')

  // 3 Breathing Low-Clearance Quilt Gates inside tunnel (must curl into Plush Ball to roll under!)
  const gateXs=[-7.0,-3.0,1.0]
  for(let i=0;i<gateXs.length;i++){
    const gx=gateXs[i]
    const gNode=G(scene,gx,2.8,-13.4)
    // Soft puffy curtain hanging down from ceiling, leaving ~1.05m gap at bottom
    const drop=B(gNode,i===1?0xffcf99:0xd8b2f2,0,2.65,0,.75,3.2,6.0,.32)
    // Cute yellow-dotted trim at bottom edge so the crawl gap is super readable
    B(gNode,0xfff3bf,0,1.08,0,.8,.16,5.9,.06)
    tunnelGates.push({
      x:gx,z:-13.4,w:.9,d:6.2,
      baseClearance:1.08,
      clearance:1.08,
      breathe:i===1?.26:.1,
      phase:i*2.1,
      node:gNode,
      drop
    })
  }
  // Low crawl fold guarding the secret family photo alcove at (-3.2, 2.8, -16.7)
  const alcoveFold=G(scene,-3.2,2.8,-16.6)
  B(alcoveFold,0xffb3c8,0,2.65,0,3.6,3.2,.65,.26)
  B(alcoveFold,0xffe9a8,0,1.06,0,3.5,.14,.7,.05)
  tunnelGates.push({
    x:-3.2,z:-16.6,w:3.6,d:.85,
    baseClearance:1.06,clearance:1.06,breathe:.08,phase:4.2,
    node:alcoveFold,drop:alcoveFold.children[0]
  })

  // Hidden Family Photo Frame in Secret Alcove (-3.2, 3.55, -18.3)
  const photoFrame=G(scene,-3.2,3.6,-18.2)
  B(photoFrame,0xffd07a,0,0,0,1.8,1.4,.18,.08)
  makePanel(photoFrame,0,0,.11,1.52,1.12,c=>{
    c.fillStyle='#fff2d2';c.fillRect(0,0,512,512)
    c.fillStyle='#ffd0dc';c.fillRect(24,24,464,464)
    // Cute painted pillow-fight illustration of the 4 bears
    const bears=[
      [115,300,'#b88360',48],
      [215,275,'#80462e',55],
      [315,310,'#ffe7b8',42],
      [402,330,'#d99a5f',34]
    ]
    for(const [bx,by,col,r] of bears){
      c.fillStyle=col
      c.beginPath();c.arc(bx-r*.62,by-r*.65,r*.36,0,PI*2);c.fill()
      c.beginPath();c.arc(bx+r*.62,by-r*.65,r*.36,0,PI*2);c.fill()
      c.beginPath();c.arc(bx,by,r,0,PI*2);c.fill()
      c.fillStyle='#291d27'
      c.beginPath();c.arc(bx-r*.28,by-r*.08,5,0,PI*2);c.fill()
      c.beginPath();c.arc(bx+r*.28,by-r*.08,5,0,PI*2);c.fill()
    }
    c.fillStyle='#e85c78';c.font='bold 46px sans-serif';c.textAlign='center'
    c.fillText('♥ 枕头大战 ♥',256,112)
  })

  // Spring cushion at tunnel exit (4.6, 2.8, -13.2) lifting up onto Giant's Bed
  const exitPadNode=G(scene,4.6,2.8+.32,-13.2)
  B(exitPadNode,0xffcc70,0,0,0,2.8,.64,2.8,.28)
  pillows.push({
    x:4.6,z:-13.2,w:2.8,d:2.8,topY:3.44,h:.64,boost:13.6,isSuper:true,node:exitPadNode,squash:0,squashV:0
  })

  // ===== ZONE 08: GIANT'S ROLL (巨人的翻身 — Tilting Main Bed) =====
  const bedCenter={x:11.5,y:4.2,z:-4.2}
  const bedSize={w:12.4,d:16.2}
  const bedRoot=G(scene,bedCenter.x,bedCenter.y,bedCenter.z)
  // Static Wooden Bed Frame underneath
  B(scene,0x8f5b42,bedCenter.x,1.55,bedCenter.z,bedSize.w+.8,3.1,bedSize.d+.8,.22)
  // Bed headboard at north side
  B(scene,0x7d4c36,bedCenter.x,5.2,bedCenter.z-bedSize.d/2-.35,bedSize.w+1.1,6.4,.7,.2)
  addSolid(bedCenter.x,bedCenter.z-bedSize.d/2-.35,bedSize.w+1.1,.8,8.5)
  // 4 Bedposts with glowing Star Anchors
  const postCoords=[[-6.3,-8.2],[6.3,-8.2],[-6.3,8.2],[6.3,8.2]]
  for(const [px,pz] of postCoords){
    D(scene,0x9e684c,bedCenter.x+px,4.6,bedCenter.z+pz,.32,9.2)
    O(scene,0xffdf8c,bedCenter.x+px,9.3,bedCenter.z+pz,.46)
  }

  // Tilting Mattress Group (rotates around Z-axis during Giant's Roll!)
  const mattress=B(bedRoot,0xfff3df,0,-.5,0,bedSize.w,1.0,bedSize.d,.36)
  // Pastel patchwork quilt cover on mattress
  B(bedRoot,0x8bb6f2,0,.04,1.2,bedSize.w-.3,.12,bedSize.d-2.8,.06).castShadow=false
  // The Giant Sleeping Quilt Mound ("巨人被包") that breathes & rolls
  const giantMound=G(bedRoot,-1.6,1.15,-5.2)
  O(giantMound,0x6e8ed9,0,0,0,3.6,2.1,3.2)
  O(giantMound,0x86a5eb,1.4,.35,1.2,2.4,1.5,2.2)
  // Sleeping "Zzz" floating sprite above the giant mound
  const zzzSprite=makePanel(giantMound,0,2.7,0,2.4,1.5,c=>{
    c.clearRect(0,0,512,512)
    c.fillStyle='#ffe89c'
    c.font='bold 150px sans-serif'
    c.textAlign='center'
    c.fillText('Z z z',256,310)
  },0,0,true)
  zzzSprite.mesh.castShadow=false

  // 3 Stitched Bolster Shelters on the bed (stop Mengmeng from sliding off during tilt!)
  const bedBolsters=[
    {lx:-2.2,lz:-4.2,w:1.3,d:3.2,h:1.05,col:0xffa9b8},
    {lx:2.2,lz:-0.4,w:1.3,d:3.2,h:1.05,col:0x9de0ce},
    {lx:-2.4,lz:3.4,w:1.3,d:3.2,h:1.05,col:0xffd47e}
  ]
  for(const bol of bedBolsters){
    B(bedRoot,bol.col,bol.lx,bol.h/2,bol.lz,bol.w,bol.h,bol.d,.45)
  }

  // Side Quilt Ramp on right edge of bed (great for Plush Ball speed rolling!)
  const rampMesh=B(bedRoot,0xffb794,5.0,.95,1.2,1.9,.45,6.8,.16)
  rampMesh.rotation.x=-.26

  // ===== ZONE 09: FLOATING DREAM (漂浮的梦 — Low Gravity Sky) =====
  function addUpdraft(x,z,r,minY,maxY,force=21){
    const col=G(scene,x,0,z)
    // Glowing base ring
    const baseRing=new T.Mesh(
      new T.TorusGeometry(r*.88,.1,10,36),
      glowMat(0xc79bff,.85)
    )
    baseRing.rotation.x=PI/2
    baseRing.position.y=minY+.08
    col.add(baseRing)
    // Swirling rising wind ribbons/motes
    const swirls=[]
    for(let i=0;i<14;i++){
      const s=O(col,glowMat(i%2?0xffe79b:0xb8e6ff,.62),0,minY+i*(maxY-minY)/14,0,.095)
      s.castShadow=false
      swirls.push({mesh:s,a:i*1.1,h:(i/14)})
    }
    updrafts.push({x,z,r,minY,maxY,force,swirls,baseRing})
  }

  // Main starlight updraft at the foot of the bed leading to the floating sky!
  addUpdraft(11.5,5.4,2.4,4.0,14.8,24)
  // Two gentle safety-net updrafts in the middle of the bedroom so falling from sky is easy to recover
  addUpdraft(6.4,1.2,2.1,0.0,14.5,24)
  addUpdraft(-5.4,2.2,2.1,0.0,15.0,24)

  // Floating Pastel Dream Clouds
  const cloudSpecs=[
    [9.4,12.2,5.6,4.2,3.8,0xfff4fc,.22,.9,0],
    [4.6,13.1,7.2,4.0,3.6,0xe8f0ff,.26,1.1,1.5],
    [-1.4,14.0,4.8,4.2,3.8,0xffeef8,.24,1.0,3.1],
    [-4.8,14.5,0.6,3.8,3.6,0xf4f0ff,.22,1.2,4.4]
  ]
  for(const [x,y,z,w,d,col,amp,speed,phase] of cloudSpecs){
    const node=G(scene,x,y,z)
    O(node,col,0,-.35,0,w*.52,.78,d*.52)
    O(node,col,-w*.28,-.2,d*.18,w*.32,.56,d*.32)
    O(node,col,w*.28,-.2,-d*.16,w*.32,.56,d*.32)
    O(node,0xfff9e2,0,.02,0,w*.44,.18,d*.44).castShadow=false
    clouds.push({x,y,z,w,d,baseY:y,amp,speed,phase,node})
  }

  // Decorative floating paper boats & golden crescent hoops in the dream sky
  for(const [bx,by,bz,ry] of [[6.8,15.6,-1.5,.4],[-7.5,16.2,6.2,1.2],[14.2,14.5,-8.5,-.6]]){
    const boat=G(scene,bx,by,bz)
    boat.rotation.y=ry
    B(boat,0xfff8e6,0,0,0,1.6,.4,.75,.08)
    const sail=new T.Mesh(new T.ConeGeometry(.55,1.1,4),new T.MeshStandardMaterial({color:0xffd98a}))
    sail.position.y=.65
    boat.add(sail)
  }

  // ===== ZONE 10: NIGHTMARE BUBBLE ARENA (噩梦泡泡) =====
  const arena={x:0,y:14.8,z:-5.5}
  // Main crescent Moon Cloud Deck on south side of arena (safe home base for the boss rescue!)
  const moonDeck=G(scene,arena.x,arena.y,arena.z+5.8)
  O(moonDeck,0xfff2cf,0,-.5,0,4.2,.95,2.6)
  O(moonDeck,0xffdf8e,-2.4,-.38,-.6,2.1,.78,1.8)
  O(moonDeck,0xffdf8e,2.4,-.38,-.6,2.1,.78,1.8)
  clouds.push({x:arena.x,y:arena.y,z:arena.z+5.8,w:7.2,d:4.2,baseY:arena.y,amp:.12,speed:.7,phase:0,node:moonDeck})

  // 4 Fragile Dream Bubble Platforms orbiting the central Giant Nightmare Bubble
  const padAngles=[PI*.15,PI*.85,PI*1.25,PI*1.75]
  for(let i=0;i<padAngles.length;i++){
    const a=padAngles[i]
    const px=arena.x+cos(a)*5.7
    const pz=arena.z+sin(a)*5.5
    const node=G(scene,px,arena.y,pz)
    const mat=new T.MeshStandardMaterial({
      color:0xb8e6ff,emissive:0x4b5ca8,emissiveIntensity:.55,
      transparent:true,opacity:.72,roughness:.15
    })
    const orb=O(node,mat,0,-.35,0,2.25,.85,2.25)
    orb.castShadow=false
    const rim=new T.Mesh(new T.TorusGeometry(1.95,.07,8,28),glowMat(0xe8f8ff,.85))
    rim.rotation.x=PI/2
    node.add(rim)
    bubblePads.push({
      x:px,y:arena.y,z:pz,r:2.25,node,mat,rim,
      state:'ready',timer:0,phase:i*1.4
    })
  }

  // Central Giant Nightmare Bubble trapping 宝宝熊
  const bossBubble=G(scene,arena.x,arena.y+1.8,arena.z)
  const bossMat=new T.MeshStandardMaterial({
    color:0x6636a8,emissive:0x361468,emissiveIntensity:.85,
    transparent:true,opacity:.56,roughness:.12
  })
  const bossShell=O(bossBubble,bossMat,0,0,0,2.2,2.2,2.2)
  bossShell.castShadow=false
  const bossSwirls=[]
  for(let i=0;i<3;i++){
    const ring=new T.Mesh(
      new T.TorusGeometry(2.35,.07,8,36),
      glowMat(i%2?0xd17bff:0xff74b1,.8)
    )
    ring.rotation.set(i*.8,i*1.1,0)
    bossBubble.add(ring)
    bossSwirls.push(ring)
  }

  // 3 Nightmare Anchor Bubbles tethered to the central Giant Bubble
  const anchorPositions=[
    [arena.x-5.6,arena.y+2.2,arena.z],
    [arena.x+5.6,arena.y+2.2,arena.z],
    [arena.x,arena.y+2.5,arena.z-5.8]
  ]
  for(let i=0;i<3;i++){
    const [ax,ay,az]=anchorPositions[i]
    const node=G(scene,ax,ay,az)
    const mat=new T.MeshStandardMaterial({
      color:0xa84be8,emissive:0x5f1fa8,emissiveIntensity:.9,
      transparent:true,opacity:.82
    })
    O(node,mat,0,0,0,1.05).castShadow=false
    const core=O(node,glowMat(0xffd97d),0,0,0,.38)
    core.castShadow=false
    // Glowing tether beam connecting anchor to central bubble
    const beam=D(scene,glowMat(0xc968ff,.65),0,0,0,.1,1)
    beam.castShadow=false
    const aPos=new T.Vector3(ax,ay,az)
    const bPos=new T.Vector3(arena.x,arena.y+1.8,arena.z)
    beam.position.lerpVectors(aPos,bPos,.5)
    beam.scale.y=aPos.distanceTo(bPos)
    beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),bPos.clone().sub(aPos).normalize())
    anchors.push({id:i,pos:aPos,baseY:ay,node,beam,popped:false})
  }

  // 2 Patrolling Dream-Pop Orbs circling the arena (playfully boing player if touched)
  for(let i=0;i<2;i++){
    const node=G(scene,arena.x,arena.y+1.2,arena.z)
    O(node,new T.MeshStandardMaterial({color:0xff5e9d,emissive:0x8a1c56,transparent:true,opacity:.85}),0,0,0,.72).castShadow=false
    O(node,glowMat(0xfff0a8),0,0,0,.25).castShadow=false
    patrollers.push({node,angle:i*PI,radius:5.6,speed:.55*(i?1:-1),pos:node.position})
  }

  // ===== GRAPPLE HOOKS (魔法帽绳可勾挂点) =====
  function addHook(id,x,y,z,kind='swing',label='帽绳摆荡',radius=9.5){
    const node=G(scene,x,y,z)
    const core=O(node,glowMat(0xffe680),0,0,0,.32)
    core.castShadow=false
    const ring=new T.Mesh(
      new T.TorusGeometry(.56,.08,8,24),
      glowMat(kind==='boss'?0xff96c8:kind==='pull'?0xffda6e:0x9cf0ff,.92)
    )
    node.add(ring)
    hooks.push({id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius})
  }
  // Pillow Mountain helper hook
  addHook('pillow-top',-12.2,11.6,-0.8,'swing','勾住星挂饰飞上枕头山',10.5)
  // Quilt Curtain pull hook
  addHook('curtain-pull',-11.2,4.5,-13.4,'pull','用帽绳拉开被角',7.0)
  // Giant's Bed Star Anchors (help steady or zip across during bed tilt!)
  addHook('bed-1',6.4,7.4,-6.5,'swing','勾住床柱星锚',9.5)
  addHook('bed-2',16.4,7.4,-2.0,'swing','勾住床柱星锚',9.5)
  addHook('bed-3',11.5,7.6,2.8,'swing','勾住床尾星锚',9.5)
  // Floating Dream sky grapple hooks
  addHook('sky-1',2.0,16.4,5.6,'swing','空中帽绳荡过去',11.5)
  addHook('sky-2',-1.2,17.4,1.2,'swing','飞向月亮云床',11.5)
  // Nightmare Anchor Bubble grapple hooks
  anchors.forEach((a,i)=>{
    addHook('anchor-'+i,a.pos.x,a.pos.y,a.pos.z,'anchor','用帽绳扯破噩梦锚点',9.2)
  })
  // Central Boss Bubble grapple hook (activated after all 3 anchors pop!)
  addHook('boss-bubble',arena.x,arena.y+1.8,arena.z,'boss','拉破巨型噩梦泡泡救出宝宝熊！',9.5)
  hooks.find(h=>h.id==='boss-bubble').active=false

  // ===== 3 COLLECTIBLE DREAM STARFIRES (梦境星火) =====
  const starCoords=[
    [-10.2,11.3,-4.4,'枕头山顶的星火'],
    [3.2,4.0,-13.4,'被窝深处的星火'],
    [11.5,5.5,2.6,'巨床星光的星火']
  ]
  for(let i=0;i<starCoords.length;i++){
    const [sx,sy,sz,label]=starCoords[i]
    const node=G(scene,sx,sy,sz)
    const mat=new T.MeshStandardMaterial({color:0xffe46b,emissive:0xffa61a,emissiveIntensity:1.1})
    O(node,mat,0,0,0,.38,.52,.38).castShadow=false
    const aura=O(node,glowMat(0xfff0a3,.3),0,0,0,.74)
    aura.castShadow=false
    starfires.push({id:i,x:sx,y:sy,z:sz,baseY:sy,label,node,collected:false})
  }

  // ===== World State & Dynamic Physics Helpers =====
  let curtainOpen=false
  let curtainProgress=0
  let bedTilt=0
  let bedPhase='calm' // 'calm' | 'warn' | 'tilt'
  let bedDir=1
  let bedCycle=0
  let nightMode=0 // 0 warm starlight, 1 aurora purple, 2 dawn ending

  function openCurtain(){
    curtainOpen=true
    curtainSolid.min.set(999,999,999)
    curtainSolid.max.set(999,999,999)
    const h=hooks.find(h=>h.id==='curtain-pull')
    if(h){h.active=false;h.node.visible=false}
  }

  function setNightMode(mode){
    nightMode=mode
    if(mode===0){
      lampLight.color.set(0xffcb78);lampLight.intensity=95
      lampBulbMat.color.set(0xffe488);lampBulbMat.emissive.set(0xffad33)
      scene.background.set(0x1f1c3d);scene.fog.color.set(0x231e45)
    }else if(mode===1){
      lampLight.color.set(0x9ce2ff);lampLight.intensity=105
      lampBulbMat.color.set(0xc8f6ff);lampBulbMat.emissive.set(0x4cb8ff)
      scene.background.set(0x162447);scene.fog.color.set(0x1b2d56)
    }else{
      // Gentle pastel dawn for the ending!
      lampLight.color.set(0xffd2a6);lampLight.intensity=120
      moonLight.color.set(0xffdfc2);moonLight.intensity=2.1
      hemi.color.set(0xffecd8);hemi.groundColor.set(0xffc7c2);hemi.intensity=1.75
      scene.background.set(0x52457a);scene.fog.color.set(0x6b588e)
    }
  }

  // Surface height & tilt info at (x, z, currentY)
  function bedSurfaceAt(x,z){
    const dx=x-bedCenter.x,dz=z-bedCenter.z
    if(abs(dx)>bedSize.w/2+.15||abs(dz)>bedSize.d/2+.15)return null
    // Surface height on tilted plane rotating around Z
    let y=bedCenter.y+dx*Math.tan(bedTilt)
    // Side ball-roll ramp on right edge
    if(dx>3.9&&dx<6.0&&dz>-2.2&&dz<4.6){
      const t=T.MathUtils.clamp((dz+2.2)/6.8,0,1)
      y=max(y,bedCenter.y+dx*Math.tan(bedTilt)+t*1.85)
    }
    return {y,tilt:bedTilt,dx,dz}
  }

  function triggerPillowSquash(p,strength=1){
    p.squashV=-5.2*strength
  }

  function updateWorld(time,dt,playerPos,musicPlaying,bossDefeated){
    // Floating dream dust motes
    const arr=moteGeo.attributes.position.array
    for(let i=0;i<moteCount;i++){
      const s=moteSeed[i]
      arr[i*3]=s.x+sin(time*s.sp+s.ph)*.65
      arr[i*3+1]=s.y+cos(time*s.sp*.7+s.ph)*.55
      arr[i*3+2]=s.z+sin(time*s.sp*.5+s.ph)*.65
    }
    moteGeo.attributes.position.needsUpdate=true

    // Music box spinner
    if(musicPlaying){
      musicSpinner.rotation.y+=dt*3.8
      musicSpinner.position.y=1.28+sin(time*8)*.08
    }

    // Star lamp pulse
    lampHalo.scale.setScalar(.9*(1+.12*sin(time*2.8)))

    // Quilt curtain opening animation
    if(curtainOpen&&curtainProgress<1){
      curtainProgress=min(1,curtainProgress+dt*1.9)
      curtainGroup.rotation.z=-curtainProgress*1.45
      curtainGroup.position.y=2.8+curtainProgress*1.6
    }

    // Pillow squash & bounce spring animation
    for(const p of pillows){
      const force=-p.squash*44-p.squashV*6.8
      p.squashV+=force*dt
      p.squash+=p.squashV*dt
      const sy=T.MathUtils.clamp(1+p.squash,.56,1.25)
      const sxz=1-(sy-1)*.38
      p.node.scale.set(sxz,sy,sxz)
      p.node.position.y=p.topY-p.h/2+(sy-1)*p.h*.4
    }

    // Tunnel breathing quilt arches
    for(const g of tunnelGates){
      const wave=sin(time*1.6+g.phase)*g.breathe
      g.clearance=g.baseClearance+wave
      g.node.position.y=2.8+wave
    }

    // Giant's Roll periodic bed tilt cycle (9.5s loop: 4.5s calm -> 1.6s warn -> 3.4s tilt)
    bedCycle=(bedCycle+dt)%9.5
    let rumbleNow=false
    if(bedCycle<4.5){
      bedPhase='calm'
      bedTilt=T.MathUtils.damp(bedTilt,0,6,dt)
    }else if(bedCycle<6.1){
      if(bedPhase==='calm'){
        bedDir*=-1
        rumbleNow=true
      }
      bedPhase='warn'
      bedTilt=sin(time*24)*.015
    }else{
      bedPhase='tilt'
      const localT=(bedCycle-6.1)/3.4
      const target=sin(localT*PI)*bedDir*.235
      bedTilt=T.MathUtils.damp(bedTilt,target,8,dt)
    }
    bedRoot.rotation.z=bedTilt
    // Giant mound breathing
    giantMound.scale.set(1+.04*sin(time*2.1),1+.07*cos(time*2.1),1+.04*sin(time*2.1))
    zzzSprite.mesh.position.y=2.7+sin(time*1.8)*.35
    zzzSprite.mesh.rotation.y=sin(time*.7)*.25

    // Updraft swirling particles
    for(const u of updrafts){
      u.baseRing.rotation.z=time*1.5
      for(const s of u.swirls){
        s.h=(s.h+dt*.55)%1
        const ang=s.a+time*3.2+s.h*5
        const rad=u.r*(.35+.55*sin(s.h*PI))
        s.mesh.position.set(cos(ang)*rad,u.minY+s.h*(u.maxY-u.minY),sin(ang)*rad)
        s.mesh.scale.setScalar(.13*(.5+.8*sin(s.h*PI)))
      }
    }

    // Floating clouds bobbing
    for(const c of clouds){
      c.y=c.baseY+sin(time*c.speed+c.phase)*c.amp
      c.node.position.y=c.y
    }

    // Fragile Dream Bubble platforms
    for(const bp of bubblePads){
      if(bp.state==='ready'){
        bp.node.visible=true
        bp.node.position.y=bp.y+sin(time*2.2+bp.phase)*.14
        bp.node.scale.setScalar(1)
        bp.mat.color.set(0xb8e6ff)
        bp.mat.emissive.set(0x4b5ca8)
      }else if(bp.state==='shaking'){
        bp.timer-=dt
        const shake=sin(time*38)*.09
        bp.node.position.x=bp.x+shake
        bp.node.scale.setScalar(1+.12*sin(time*22))
        bp.mat.color.set(0xff8ec8)
        bp.mat.emissive.set(0xb82e78)
        if(bp.timer<=0){
          bp.state='popped'
          bp.timer=3.0
          bp.node.visible=false
          bp.node.position.x=bp.x
        }
      }else if(bp.state==='popped'){
        bp.timer-=dt
        if(bp.timer<=0){
          bp.state='ready'
          bp.node.visible=true
        }
      }
    }

    // Nightmare anchors & giant bubble
    for(const a of anchors){
      a.node.visible=!a.popped
      a.beam.visible=!a.popped
      if(!a.popped){
        a.pos.y=a.baseY+sin(time*2.6+a.id*2)*.28
        a.node.position.y=a.pos.y
        a.node.rotation.y=time*1.5
        const hook=hooks.find(h=>h.id==='anchor-'+a.id)
        if(hook){
          hook.pos.copy(a.pos)
          hook.node.position.copy(a.pos)
        }
      }
    }

    bossBubble.visible=!bossDefeated
    if(!bossDefeated){
      const remaining=anchors.filter(a=>!a.popped).length
      bossBubble.position.y=arena.y+1.8+sin(time*2)*.22
      bossBubble.scale.setScalar(remaining===0?1+.08*sin(time*12):1)
      bossMat.color.set(remaining===0?0xc962ff:0x6636a8)
      bossSwirls.forEach((r,i)=>{
        r.rotation.x+=dt*(.8+i*.3)*(remaining===0?2.5:1)
        r.rotation.y+=dt*(1.1-i*.2)
      })
    }

    // Patrolling nightmare orbs
    for(const orb of patrollers){
      orb.node.visible=!bossDefeated
      if(!bossDefeated){
        orb.angle+=dt*orb.speed
        orb.node.position.set(
          arena.x+cos(orb.angle)*orb.radius,
          arena.y+1.15+sin(time*3+orb.angle)*.35,
          arena.z+sin(orb.angle)*orb.radius
        )
      }
    }

    // Grapple hooks spin
    for(const h of hooks){
      h.node.visible=h.active
      if(h.active){
        h.ring.rotation.y=time*2.2
        h.ring.rotation.x=sin(time*1.7)*.5
      }
    }

    // Dream Starfires bobbing
    for(const sf of starfires){
      sf.node.visible=!sf.collected
      if(!sf.collected){
        sf.node.position.y=sf.baseY+sin(time*3.2+sf.id)*.24
        sf.node.rotation.y=time*2.4
      }
    }

    // Hidden photo bob
    if(photoFrame.visible){
      photoFrame.rotation.y=sin(time*1.5)*.16
    }

    return {rumbleNow,bedPhase,bedTilt,bedDir}
  }

  return {
    solids,pillows,tunnelGates,hooks,updrafts,clouds,bubblePads,anchors,patrollers,starfires,
    bedCenter,bedSize,bedBolsters,arena,
    curtainGroup,photoFrame,slipper,musicBox,starLamp,scaleGroup,bossBubble,
    setScaleDisplay,openCurtain,setNightMode,bedSurfaceAt,triggerPillowSquash,updateWorld,
    get curtainOpen(){return curtainOpen},
    get bedTilt(){return bedTilt},
    get bedPhase(){return bedPhase},
    get nightMode(){return nightMode}
  }
}
