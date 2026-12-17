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

// Custom adorable 3D Artist Cat Companion (小猫 · 墨墨)
function buildCatPal(parent){
  const root=G(parent)
  const pivot=G(root,0,.56,0)
  O(pivot,0x8e93a6,0,0,0,.4,.46,.34)
  O(pivot,0xfffbf4,0,-.04,.16,.28,.34,.2)
  // Head & Pointy Cat Ears
  const head=G(pivot,0,.56,.02)
  O(head,0x8e93a6,0,0,0,.4,.36,.36)
  O(head,0xfffbf4,0,-.08,.2,.22,.16,.18)
  for(const s of [-1,1]){
    const ear=new T.Mesh(new T.ConeGeometry(.14,.28,4),new T.MeshStandardMaterial({color:0x8e93a6}))
    ear.position.set(s*.24,.34,0);ear.rotation.z=-s*.22
    head.add(ear)
    O(head,0x221c29,s*.15,.04,.32,.055,.065,.035)
    O(head,0xffffff,s*.15-.015,.06,.35,.018)
    O(head,0xff9cb0,s*.24,-.04,.27,.055,.028,.02)
  }
  O(head,0xff7f98,0,-.05,.37,.055,.04,.03)
  // Cute red artist beret on head!
  O(head,0xe6495c,.08,.36,-.02,.32,.11,.3)
  O(head,0xe6495c,.12,.46,-.02,.05,.08,.05)
  // Swishing ink-tipped tail
  const tail=G(pivot,0,-.12,-.3)
  O(tail,0x8e93a6,0,.16,-.18,.08,.3,.08).rotation.x=-.6
  O(tail,0x3c4b75,0,.3,-.32,.09,.12,.09)
  // Paws
  const paws=[]
  for(const s of [-1,1]){
    const pw=G(pivot,s*.36,.12,.05)
    O(pw,0x8e93a6,0,-.18,0,.09,.22,.09)
    O(pw,0xfffbf4,0,-.3,0,.095)
    paws.push(pw)
  }
  function animate(time,cheer=false){
    pivot.position.y=.56+abs(sin(time*(cheer?7.5:2.8)))*(cheer?.18:.03)
    tail.rotation.z=sin(time*4.5)*.35
    head.rotation.y=sin(time*1.7)*.22
    paws[1].rotation.z=cheer?1.8+.4*sin(time*12):.2
  }
  return {root,animate}
}

export function buildDeskWorld(scene){
  const solids=[]
  const hooks=[]
  const doodleWalls=[]   // Erasable sketched ink walls!
  const paperBridges=[]  // Drawable 3D paper bridges!
  const stars=[]         // 3 collectible watercolor stars
  const inkAnchors=[]    // 3 boss ink anchors
  const platforms2D=[]   // 2D Notebook side-scroller platforms
  const doodles2D=[]     // Animated 2D notebook enemies

  function addSolid(x,z,w,d,h,low=0,tag=''){
    const box=new T.Box3(
      new T.Vector3(x-w/2,low,z-d/2),
      new T.Vector3(x+w/2,h,z+d/2)
    )
    box.tag=tag
    solids.push(box)
    return box
  }

  // ===== Atmosphere & Warm Study Desk Lighting =====
  const studyBg=new T.Color(0x2a243d)
  const goldenBg=new T.Color(0x4b3d59)
  scene.background=studyBg.clone()
  scene.fog=new T.FogExp2(0x2e2742,.009)

  const hemi=new T.HemisphereLight(0xffe9c7,0xc99c7b,1.45)
  scene.add(hemi)

  const deskSun=new T.DirectionalLight(0xfff0d1,1.65)
  deskSun.position.set(16,32,16)
  deskSun.castShadow=true
  deskSun.shadow.mapSize.set(2048,2048)
  Object.assign(deskSun.shadow.camera,{left:-32,right:32,top:30,bottom:-30,far:92})
  deskSun.shadow.normalBias=.03
  deskSun.shadow.bias=-.0002
  scene.add(deskSun)

  const lampLight=new T.PointLight(0xffcb78,135,34,1.4)
  lampLight.position.set(-11,10,16)
  scene.add(lampLight)

  const paperLight=new T.PointLight(0xfff7e2,105,32,1.35)
  paperLight.position.set(-12,8,4)
  scene.add(paperLight)

  const bossLight=new T.PointLight(0xb288ff,125,36,1.35)
  bossLight.position.set(-9,16,-18.5)
  scene.add(bossLight)

  // ===== Giant Warm Oak Desktop & Study Room Shell (54 x 52) =====
  for(let i=0;i<26;i++){
    B(scene,[0xc99463,0xc28b59,0xd19c6b][i%3],0,-.12,i*2-25,54,.24,1.98,.01).castShadow=false
  }
  // Desk mat & brass ruler markings along front edge
  B(scene,0x436a6e,0,.015,19.5,18,.03,8,.04).castShadow=false
  for(let i=-22;i<=22;i+=2){
    B(scene,0xffe49e,i,.02,24.4,.08,.02,i%4===0?1.1:.6,0).castShadow=false
  }

  // Study room walls & bookshelf backdrop
  const wallSpecs=[
    [0,15,-26,54,30,0],
    [0,15,26,54,30,PI],
    [-27,15,0,52,30,PI/2],
    [27,15,0,52,30,-PI/2]
  ]
  for(const [x,y,z,w,h,ry] of wallSpecs){
    const wg=G(scene,x,0,z)
    wg.rotation.y=ry
    B(wg,0x3c3454,0,y,-.22,w,h,.44,0).castShadow=false
    B(wg,0x594c75,0,3.2,.05,w,6.4,.18,0).castShadow=false
    B(wg,0xdfba8c,0,6.5,.14,w,.32,.26,.06).castShadow=false
  }

  // Painted Corkboard & Starry Sketches on Back Wall (z = -25.6)
  makePanel(scene,2,18.5,-25.6,36,10.5,c=>{
    c.fillStyle='#c99362';c.fillRect(0,0,512,512)
    c.strokeStyle='#7a4d2b';c.lineWidth=22;c.strokeRect(12,12,488,488)
    // Pinned paper notes & cute crayon drawings!
    const notes=[[50,60,130,170,'#fff8e0'],[210,80,145,185,'#e8f8ff'],[375,55,105,155,'#ffe8ef'],[105,270,170,170,'#fff3cc'],[310,285,155,155,'#e9ffe8']]
    for(const [x,y,w,h,col] of notes){
      c.fillStyle=col;c.fillRect(x,y,w,h)
      c.fillStyle='#e85468';c.beginPath();c.arc(x+w/2,y+16,10,0,PI*2);c.fill()
    }
    c.fillStyle='#5c3a24';c.font='bold 42px sans-serif';c.textAlign='center'
    c.fillText('★ 萌萌画室 ★',282,190)
  })

  // ===== SPAWN PLAZA: Artist Cat, Adventure Diary, Desk Lamp, Globe, Stapler =====
  const catPal=buildCatPal(scene)
  catPal.root.position.set(-3.2,0,18.8)
  catPal.root.rotation.y=.5

  // Easter Egg 1: Open Adventure Diary Notebook at (4.2, 0, 21.2)
  const diaryGroup=G(scene,4.2,0,21.2)
  B(diaryGroup,0x45709e,0,.18,0,4.2,.36,3.0,.08)
  const diaryCanvas=document.createElement('canvas')
  diaryCanvas.width=512;diaryCanvas.height=360
  const dCtx=diaryCanvas.getContext('2d')
  const diaryTex=new T.CanvasTexture(diaryCanvas)
  diaryTex.colorSpace=T.SRGBColorSpace
  const diaryPage=new T.Mesh(new T.PlaneGeometry(3.8,2.65),new T.MeshBasicMaterial({map:diaryTex}))
  diaryPage.rotation.x=-PI/2
  diaryPage.position.y=.38
  diaryGroup.add(diaryPage)
  function drawDiary(sketched){
    dCtx.fillStyle='#fffaf0';dCtx.fillRect(0,0,512,360)
    dCtx.strokeStyle='#b8d8f0';dCtx.lineWidth=3
    for(let y=44;y<340;y+=34){dCtx.beginPath();dCtx.moveTo(20,y);dCtx.lineTo(492,y);dCtx.stroke()}
    dCtx.strokeStyle='#e0b484';dCtx.lineWidth=6
    dCtx.beginPath();dCtx.moveTo(256,10);dCtx.lineTo(256,350);dCtx.stroke()
    dCtx.fillStyle='#593b2a';dCtx.font='bold 30px sans-serif';dCtx.textAlign='center'
    if(!sketched){
      dCtx.fillText('萌萌的冒险日记',130,90)
      dCtx.fillText('(按 E 坐下画画)',382,190)
    }else{
      dCtx.fillText('今晚的奇妙画卷 ♥',130,68)
      // Cute crayon sketches of a bear, snowman, duck, and star!
      dCtx.fillStyle='#b88360';dCtx.beginPath();dCtx.arc(128,195,52,0,PI*2);dCtx.fill()
      dCtx.fillStyle='#ffd952';dCtx.beginPath();dCtx.arc(380,150,42,0,PI*2);dCtx.fill()
      dCtx.fillStyle='#72d6ff';dCtx.fillRect(320,220,120,65)
      dCtx.fillStyle='#e85468';dCtx.font='bold 34px sans-serif';dCtx.fillText('★ 冒险继续！★',380,320)
    }
    diaryTex.needsUpdate=true
  }
  drawDiary(false)
  addSolid(4.2,21.2,4.2,3.0,.42)

  // Easter Egg 2: Giant Gooseneck Desk Lamp at (-14.5, 0, 17.5)
  const lampGroup=G(scene,-14.5,0,17.5)
  D(lampGroup,0x3a6e7d,0,.35,0,1.6,.7)
  D(lampGroup,0xd8b470,0,4.2,0,.28,8.0)
  const lampHead=G(lampGroup,1.4,8.0,0)
  lampHead.rotation.z=-.55
  const shadeCone=new T.Mesh(new T.ConeGeometry(2.1,2.6,24),new T.MeshStandardMaterial({color:0x4a8e9c}))
  lampHead.add(shadeCone)
  const bulbMat=new T.MeshBasicMaterial({color:0xffe494})
  O(lampHead,bulbMat,0,-1.1,0,.75).castShadow=false
  addSolid(-14.5,17.5,3.2,3.2,1.2)

  // Easter Egg 3: Spinning Vintage Globe at (19.5, 0, 19.2)
  const globeGroup=G(scene,19.5,0,19.2)
  D(globeGroup,0x7d4c2c,0,.45,0,1.5,.9)
  D(globeGroup,0xd6a85c,0,1.4,0,.22,1.4)
  const globeOrb=G(globeGroup,0,3.2,0)
  O(globeOrb,0x4ca8d6,0,0,0,1.55)
  // Cute continents painted with spheres
  O(globeOrb,0x7cd68b,.9,.55,.85,.62,.48,.48)
  O(globeOrb,0x8ae089,-.95,-.25,.85,.58,.62,.42)
  O(globeOrb,0xffe48c,.2,.65,-1.1,.52,.45,.42)
  addSolid(19.5,19.2,3.2,3.2,4.8)

  // Easter Egg 4: Giant Red Stapler Catapult at (-8.5, 0, 14.5)
  const staplerGroup=G(scene,-8.5,0,14.5)
  B(staplerGroup,0x495363,0,.22,0,2.2,.44,4.2,.1)
  const staplerTop=G(staplerGroup,0,.55,-1.6)
  B(staplerTop,0xe6454d,0,.38,1.6,2.1,.76,4.0,.2)
  const staplerPad={x:-8.5,z:14.5,w:2.4,d:4.2,topY:1.35,boost:15.6,top:staplerTop,kick:0}

  // ===== ZONE 21: PENCIL FOREST (铅笔森林) =====
  function addPencil(x,z,h,col,tiltX=0,tiltZ=0){
    const pg=G(scene,x,0,z)
    pg.rotation.set(tiltX,0,tiltZ)
    D(pg,col,0,h/2,0,.56,h)
    // Wood sharpened cone & graphite tip
    const cone=new T.Mesh(new T.ConeGeometry(.56,1.55,12),new T.MeshStandardMaterial({color:0xf2cf9e}))
    cone.position.y=h+.78
    pg.add(cone)
    const tip=new T.Mesh(new T.ConeGeometry(.18,.48,10),new T.MeshStandardMaterial({color:col}))
    tip.position.y=h+1.35
    pg.add(tip)
    addSolid(x,z,1.2,1.2,h+1.2)
  }
  const pencilDefs=[
    [6.5,16.5,6.5,0xf25c6e],[10.5,17.2,7.8,0xffb84d],[15.2,18.2,6.2,0x64d6a8],
    [18.8,13.5,8.2,0x5cb8f2],[22.2,10.2,9.2,0xa682f2],[20.8,5.8,7.4,0xff82a8],
    [-14.5,11.2,7.6,0xffc95c],[-22.8,13.2,8.5,0x68d4b8],[-24.2,7.2,9.0,0xff7585],
    [-23.6,2.2,6.8,0x78b8ff]
  ]
  for(const [px,pz,ph,col] of pencilDefs)addPencil(px,pz,ph,col)

  // Stacked Dictionary Cliff on West-Center (-10.5, 0, 9.5, topY = 4.2) — reachable via Stapler Catapult!
  B(scene,0x3c6999,-10.5,1.1,9.5,6.4,2.2,5.6,.14)
  B(scene,0x8c3c54,-10.5,3.2,9.5,5.8,2.0,5.2,.14)
  addSolid(-10.5,9.5,6.4,5.6,4.2)

  // East Pencil Plateau (10.5, 0, 6.4, topY = 3.8) — leads to Bridge Easel #1!
  B(scene,0x5ea88d,10.5,1.9,6.4,12.0,3.8,8.4,.18)
  B(scene,0xfff7e2,10.5,3.72,6.4,11.4,.22,7.8,.04)
  addSolid(10.5,6.4,12.0,8.4,3.8)

  // Tilted 30cm Wooden Ruler Ramp climbing smoothly from South Desk (8.5, 0, 15.8) up to East Plateau (8.5, 3.8, 10.6)!
  function rulerRampAt(x,z){
    if(abs(x-8.5)>1.7||z<10.5||z>16.2)return null
    const t=clamp((16.2-z)/5.7,0,1)
    return t*3.82
  }
  const rulerMesh=B(scene,0xf5cf82,8.5,1.8,13.35,3.2,.24,6.8,.04)
  rulerMesh.rotation.x=.59
  makePanel(scene,8.5,1.98,13.35,3.0,6.4,c=>{
    c.fillStyle='#f7d488';c.fillRect(0,0,512,512)
    c.fillStyle='#6e4422'
    for(let y=16;y<512;y+=28)c.fillRect(0,y,y%56===0?140:80,6)
    c.font='bold 64px sans-serif';c.textAlign='center'
    c.fillText('30 cm',290,275)
  },0,-PI/2+.59)

  // ===== ZONE 22: 2D SPIRAL SKETCHBOOK WORLD (会动的涂鸦 — West Wall z = -4.2) =====
  const notebook=G(scene,-13.0,0,-4.2)
  // Thick hardcover backing & spiral rings
  B(notebook,0x34557a,0,6.2,-.35,20.0,11.6,.55,.14)
  addSolid(-13.0,-4.4,20.0,.7,12.2)
  // Spiral wire rings along top
  for(let i=-8;i<=8;i++){
    const ring=new T.Mesh(new T.TorusGeometry(.36,.07,8,16),new T.MeshStandardMaterial({color:0xd8e0e8}))
    ring.position.set(i*1.12,12.0,0)
    ring.rotation.y=PI/2
    notebook.add(ring)
  }

  // 5 2D Side-Scroller Platform Specs in world X/Y coords (paper spans x ∈ [-22.5, -3.5], y ∈ [0.8, 11.8])
  const platSpecs=[
    {minX:-21.4,maxX:-17.0,y:1.6,col:'#52a8e8'},
    {minX:-16.2,maxX:-12.4,y:3.4,col:'#ff8a6b'},
    {minX:-11.8,maxX:-7.8,y:5.2,col:'#62c994'},
    {minX:-15.6,maxX:-11.4,y:7.0,col:'#b482f2'},
    {minX:-10.6,maxX:-4.0,y:8.5,col:'#f5b841'}
  ]
  for(const pl of platSpecs)platforms2D.push(pl)

  // Paint the crisp lined 2D Sketchbook Canvas matching the exact 2D platform coordinates!
  makePanel(notebook,0,6.2,.04,19.2,11.0,c=>{
    c.fillStyle='#fffcf2';c.fillRect(0,0,512,512)
    // Notebook horizontal blue lines + pink margin
    c.strokeStyle='#cde6fa';c.lineWidth=2
    for(let y=34;y<512;y+=26){c.beginPath();c.moveTo(0,y);c.lineTo(512,y);c.stroke()}
    c.strokeStyle='#ffb3c2';c.lineWidth=4
    c.beginPath();c.moveTo(52,0);c.lineTo(52,512);c.stroke()
    // Cute background sketched sun & clouds!
    c.strokeStyle='#f5c452';c.lineWidth=6
    c.beginPath();c.arc(430,85,34,0,PI*2);c.stroke()
    c.fillStyle='#fff2b0';c.fill()
    // Draw each 2D crayon platform in exact pixel mapping: worldX ∈ [-22.6, -3.4] -> [0..512], worldY ∈ [0.7, 11.7] -> [512..0]
    for(const pl of platSpecs){
      const x0=(pl.minX-(-22.6))/19.2*512
      const x1=(pl.maxX-(-22.6))/19.2*512
      const py=(1-(pl.y-.7)/11.0)*512
      c.fillStyle=pl.col
      c.fillRect(x0,py,x1-x0,22)
      c.strokeStyle='#2b2436';c.lineWidth=4
      c.strokeRect(x0,py,x1-x0,22)
    }
    // Arrows & Exit label
    c.fillStyle='#2f6b9e';c.font='bold 24px sans-serif';c.textAlign='center'
    c.fillText('入口 ↗',64,455)
    c.fillText('★ 跳出画纸出口 ★',430,130)
  })

  // Glowing 2D Entry Portal (-20.2, 1.6, -3.8) & Exit Portal (-5.2, 8.6, -3.8)
  function makePortalRing(x,y,z,col){
    const g=G(scene,x,y,z)
    const r=new T.Mesh(new T.TorusGeometry(.95,.12,10,32),glowMat(col,.92))
    g.add(r)
    O(g,glowMat(col,.28),0,0,0,.85,.85,.12).castShadow=false
    return g
  }
  const portalIn=makePortalRing(-20.2,2.2,-3.95,0x6ae8ff)
  const portalOut=makePortalRing(-5.2,9.3,-3.95,0xffe46b)

  // 2 Living 2D Sketched Doodle Slimes patrolling inside the Notebook!
  for(const [sx,sy,minX,maxX,col] of [[-14.3,3.9,-15.8,-12.8,0x364463],[-13.5,7.5,-15.2,-11.8,0x7d3a6b]]){
    const node=G(scene,sx,sy,-3.95)
    O(node,col,0,0,0,.48,.42,.1)
    O(node,0xffffff,-.15,.08,.12,.1,.1,.04)
    O(node,0xffffff,.15,.08,.12,.1,.1,.04)
    O(node,0x111111,-.15,.08,.15,.05,.05,.03)
    O(node,0x111111,.15,.08,.15,.05,.05,.03)
    doodles2D.push({node,x:sx,y:sy,minX,maxX,dir:1,speed:2.2})
  }

  // ===== ZONE 23: DRAW A BRIDGE — CENTER INK CANYON & 2 MAGIC PAPER BRIDGES! =====
  // Shimmering dark ink chasm river on desktop floor under the gap (z ∈ [-3.2, 2.2], x ∈ [4.5, 16.5])
  const inkPool=B(scene,new T.MeshStandardMaterial({
    color:0x1b203b,emissive:0x2b3675,emissiveIntensity:.35,roughness:.1
  }),10.5,.08,-.5,12.4,.16,5.6,.04)
  inkPool.castShadow=false

  function addBridgeSite(id,easelX,easelY,easelZ,bx,by,bz,bw,bd,label){
    const easel=G(scene,easelX,easelY,easelZ)
    B(easel,0xd99e5b,0,.95,0,.22,1.9,.22,.04)
    B(easel,0xfff7e2,0,1.65,0,1.6,1.2,.12,.04)
    // Glowing pencil icon hovering above easel
    const pen=G(easel,0,2.75,0)
    pen.rotation.z=.45
    D(pen,0xffcf4d,0,0,0,.14,1.2)
    addSolid(easelX,easelZ,1.2,1.2,easelY+2.0,easelY)

    // The 3D Origami Paper Bridge that materializes when drawn!
    const bridgeMat=new T.MeshStandardMaterial({color:0xfff9eb,roughness:.5})
    const bridgeMesh=B(scene,bridgeMat,bx,by-.14,bz,bw,.28,bd,.06)
    bridgeMesh.visible=false
    bridgeMesh.scale.set(1,1,.01)
    const solid=addSolid(bx,bz,bw,bd,by,by-.3,'paperBridge')
    solid.min.set(999,999,999);solid.max.set(999,999,999)

    paperBridges.push({
      id,easelX,easelY,easelZ,bx,by,bz,bw,bd,label,pen,
      mesh:bridgeMesh,mat:bridgeMat,solid,built:false,fold:0
    })
  }
  // Bridge 1: Spans Center Ink Canyon (East Plateau -> North-East Encyclopedia Terrace)
  addBridgeSite('bridge-1',5.6,3.8,3.2, 8.5,3.86,-.5, 4.6,6.0,'跨越墨水峡谷的纸桥')
  // Bridge 2: Spans Sky Chasm (Paintbox Loft -> Grand Canvas Final Arena!)
  addBridgeSite('bridge-2',6.8,8.4,-12.5, 3.2,8.46,-15.2, 6.6,4.2,'通往大画板舞台的彩虹桥')

  // ===== ZONE 24: ERASER'S SECRET — ENCYCLOPEDIA TERRACE, PAINTBOX LOFT & DOODLE WALLS =====
  // North-East Encyclopedia Terrace (14.8, 0, -9.4, topY = 3.8)
  B(scene,0x994a59,14.8,1.9,-9.4,18.6,3.8,12.4,.18)
  B(scene,0xfff5dc,14.8,3.72,-9.4,18.0,.22,11.8,.04)
  addSolid(14.8,-9.4,18.6,12.4,3.8)

  // Hardcover Book Stairs from Encyclopedia Terrace (y=3.8) up to Paintbox Loft (y=8.4)
  B(scene,0x5288b5,13.8,4.9,-12.8,4.4,2.2,3.6,.14)
  addSolid(13.8,-12.8,4.4,3.6,6.0)
  B(scene,0x6bbf94,13.8,7.2,-15.8,4.4,2.4,3.6,.14)
  addSolid(13.8,-15.8,4.4,3.6,8.4)

  // Upper Watercolor Paintbox Loft (13.8, 0, -16.0, topY = 8.4)
  B(scene,0xfff3de,14.2,4.2,-16.8,15.6,8.4,7.4,.22)
  addSolid(14.2,-16.8,15.6,7.4,8.4)
  // Giant Watercolor Paint Pans decorating the loft!
  const paintCols=[0xf25c6e,0xffa64d,0xffe45c,0x64d68c,0x5cb8f2,0xa67cf2]
  paintCols.forEach((col,i)=>{
    B(scene,col,9.5+i*2.1,8.55,-19.2,1.6,.24,1.6,.08)
  })

  // Erasable Sketched Doodle Walls (Rub away with Shift Magic Eraser!)
  const doodleTex=paint(c=>{
    c.fillStyle='#f4ecda';c.fillRect(0,0,512,512)
    c.strokeStyle='#242130';c.lineWidth=14
    for(let i=-512;i<1024;i+=36){
      c.beginPath();c.moveTo(i,0);c.lineTo(i+380,512);c.stroke()
    }
    c.fillStyle='#e85468';c.font='bold 78px sans-serif';c.textAlign='center'
    c.fillText('橡皮擦擦掉!',256,280)
  })
  const doodleMat=new T.MeshStandardMaterial({map:doodleTex,roughness:.85})

  function addDoodleWall(id,x,y,z,w,h,d,hint){
    const mesh=B(scene,doodleMat,x,y+h/2,z,w,h,d,.08)
    const solid=addSolid(x,z,w,d,y+h,y,'doodleWall')
    doodleWalls.push({id,x,y,z,w,h,d,hint,mesh,solid,erased:false})
  }
  // Wall 0: Blocks Watercolor Star #0 on East Desk Floor
  addDoodleWall('wall-0',14.8,0,14.6,.9,3.2,4.2,'擦掉了铅笔森林的涂鸦墙！')
  // Wall 1: Hides Secret Family Photo cubby on Encyclopedia Terrace!
  addDoodleWall('wall-1',19.2,3.8,-8.2,.9,3.4,4.8,'擦开了藏着全家福的涂鸦暗格！')
  // Wall 2: Guards the Hardcover Stairs up to Paintbox Loft
  addDoodleWall('wall-2',13.8,3.8,-10.6,4.8,3.2,.9,'擦掉了挡住书本阶梯的涂鸦墙！')

  // Hidden Family Photo Frame behind Doodle Wall #1 (22.0, 5.0, -8.2)
  const photoFrame=G(scene,22.0,5.0,-8.2)
  B(photoFrame,0xffd07a,0,0,0,1.65,1.25,.16,.06)
  makePanel(photoFrame,0,0,.1,1.38,1.0,c=>{
    c.fillStyle='#fff6dc';c.fillRect(0,0,512,512)
    c.fillStyle='#ffe2b8';c.fillRect(24,24,464,464)
    // Cute sketch of Mengmeng sitting at the study desk drawing!
    c.fillStyle='#b88360';c.beginPath();c.arc(205,270,68,0,PI*2);c.fill()
    c.fillStyle='#8e93a6';c.beginPath();c.arc(345,290,52,0,PI*2);c.fill()
    c.fillStyle='#241c28'
    c.beginPath();c.arc(185,260,7,0,PI*2);c.fill()
    c.beginPath();c.arc(225,260,7,0,PI*2);c.fill()
    c.fillStyle='#c45a28';c.font='bold 44px sans-serif';c.textAlign='center'
    c.fillText('♥ 书桌画画合影 ♥',256,112)
  })
  photoFrame.rotation.y=-PI/2

  // ===== ZONE 25: GRAND CANVAS FINALE ARENA (从画里逃出来!) =====
  const arena={x:-9.0,y:8.4,z:-18.5}
  // Elevated Artboard Arena Deck (x ∈ [-18.5, 0.5], z ∈ [-24.5, -11.5], topY = 8.4)
  B(scene,0xfff7e6,-9.0,4.2,-18.0,19.0,8.4,13.0,.24)
  addSolid(-9.0,-18.0,19.0,13.0,8.4,0,'arenaDeck')
  // Connector walkway from 2D Exit Portal (-5.2, 8.4, -4.0) straight north to Arena Deck (-5.2, 8.4, -11.5)!
  B(scene,0xffe4a8,-5.2,8.1,-8.0,5.2,.6,7.6,.12)
  addSolid(-5.2,-8.0,5.2,7.6,8.4,7.8)

  // Living Ink Tornado trapping 熊哥哥 at (-9.0, 8.4, -18.5)!
  const tornado=G(scene,arena.x,arena.y,arena.z)
  const tornadoRings=[]
  for(let i=0;i<5;i++){
    const tr=new T.Mesh(
      new T.TorusGeometry(1.4+i*.32,.14,8,32),
      new T.MeshStandardMaterial({color:i%2?0x2d3254:0x6649a6,emissive:0x362470,emissiveIntensity:.6})
    )
    tr.rotation.x=PI/2
    tr.position.y=.7+i*.82
    tornado.add(tr)
    tornadoRings.push(tr)
  }
  // Cute happy painted paper dragon banner shown once Tornado is sealed back into the book!
  const happyBook=G(scene,arena.x,arena.y+.25,arena.z)
  B(happyBook,0xffe082,0,0,0,4.4,.3,3.2,.1)
  happyBook.visible=false

  // Expanding Ink-Blot Ring hazard
  const inkWaveMesh=new T.Mesh(new T.TorusGeometry(1,.16,8,44),glowMat(0x8866ff,.85))
  inkWaveMesh.rotation.x=PI/2
  inkWaveMesh.position.set(arena.x,arena.y+.36,arena.z)
  inkWaveMesh.visible=false
  scene.add(inkWaveMesh)

  // 3 Sketched Ink Anchors around the Arena (Erase with Shift OR yank with F!)
  const anchorCoords=[[-15.0,9.8,-18.5],[-9.0,9.8,-23.2],[-3.0,9.8,-18.5]]
  for(let i=0;i<3;i++){
    const [ax,ay,az]=anchorCoords[i]
    const node=G(scene,ax,ay,az)
    const mat=new T.MeshStandardMaterial({color:0x3c3363,emissive:0x6f4ad9,emissiveIntensity:.8})
    B(node,mat,0,0,0,1.45,1.45,1.45,.18)
    O(node,glowMat(0xffe478),0,0,0,.42).castShadow=false
    const beam=D(scene,glowMat(0x9b78ff,.62),0,0,0,.09,1)
    beam.castShadow=false
    const aPos=new T.Vector3(ax,ay,az),bPos=new T.Vector3(arena.x,arena.y+2.2,arena.z)
    beam.position.lerpVectors(aPos,bPos,.5)
    beam.scale.y=aPos.distanceTo(bPos)
    beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),bPos.clone().sub(aPos).normalize())
    inkAnchors.push({id:i,pos:aPos,baseY:ay,node,beam,erased:false})
  }

  // ===== 3 COLLECTIBLE WATERCOLOR STARS (水彩星贴纸) =====
  const starCoords=[
    [17.5,1.4,14.6,'铅笔森林的水彩星'],
    [-9.8,6.3,-3.72,'笔记本二维世界的水彩星'],
    [16.5,9.6,-15.5,'水彩画盒阁楼的水彩星']
  ]
  for(let i=0;i<starCoords.length;i++){
    const [sx,sy,sz,label]=starCoords[i]
    const node=G(scene,sx,sy,sz)
    const mat=new T.MeshStandardMaterial({color:0xffe45c,emissive:0xff9c24,emissiveIntensity:.95})
    const gem=new T.Mesh(new T.OctahedronGeometry(.48,0),mat)
    node.add(gem)
    O(node,glowMat(0xfff0a8,.3),0,0,0,.8).castShadow=false
    stars.push({id:i,x:sx,y:sy,z:sz,baseY:sy,label,node,collected:false})
  }

  // ===== GRAPPLE HOOKS (魔法帽绳) =====
  function addHook(id,x,y,z,kind='swing',label='帽绳摆荡',radius=9.5){
    const node=G(scene,x,y,z)
    O(node,glowMat(0xffe885),0,0,0,.3).castShadow=false
    const ring=new T.Mesh(
      new T.TorusGeometry(.55,.08,8,24),
      glowMat(kind==='boss'?0xff96c8:kind==='anchor'?0xc49eff:0x9cf4ff,.94)
    )
    node.add(ring)
    hooks.push({id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius})
  }
  addHook('dict-hook',-10.5,5.6,9.5,'swing','荡上厚字典高台',9.5)
  addHook('loft-hook',13.8,9.8,-14.8,'swing','飞上水彩画盒阁楼',10.5)
  inkAnchors.forEach((a,i)=>{
    addHook('ink-'+i,a.pos.x,a.pos.y,a.pos.z,'anchor','用帽绳扯散涂鸦锚点！',9.5)
  })
  addHook('boss-clasp',arena.x,arena.y+3.2,arena.z,'boss','拉上黄金书扣，把调皮旋风收回画本！',10.5)
  hooks.at(-1).active=false

  // ===== World State & Dynamic Update =====
  let lampMode=0
  let globeSpin=0
  let bossDefeated=false
  let waveTimer=3.4
  let waveRadius=-1

  function cycleLamp(){
    lampMode=(lampMode+1)%3
    if(lampMode===0){lampLight.color.set(0xffcb78);bulbMat.color.set(0xffe494);scene.background.set(0x2a243d)}
    else if(lampMode===1){lampLight.color.set(0x88c8ff);bulbMat.color.set(0xb8e6ff);scene.background.set(0x1b2b4a)}
    else{lampLight.color.set(0xffe7c2);bulbMat.color.set(0xfff8dc);scene.background.set(0x4b3d59)}
    scene.fog.color.copy(scene.background)
    return lampMode
  }

  function spinGlobe(){globeSpin=12}

  function eraseWall(wall){
    if(wall.erased)return
    wall.erased=true
    wall.mesh.visible=false
    wall.solid.min.set(999,999,999)
    wall.solid.max.set(999,999,999)
  }

  function buildPaperBridge(bridge,canvasEl){
    bridge.built=true
    bridge.mesh.visible=true
    bridge.solid.min.set(bridge.bx-bridge.bw/2,bridge.by-.35,bridge.bz-bridge.bd/2)
    bridge.solid.max.set(bridge.bx+bridge.bw/2,bridge.by,bridge.bz+bridge.bd/2)
    if(canvasEl){
      if(bridge.mat.map)bridge.mat.map.dispose()
      const tex=new T.CanvasTexture(canvasEl)
      tex.colorSpace=T.SRGBColorSpace
      bridge.mat.map=tex
      bridge.mat.needsUpdate=true
    }
  }

  function setBossDefeated(){
    bossDefeated=true
    tornado.visible=false
    happyBook.visible=true
    inkWaveMesh.visible=false
    waveRadius=-1
    inkAnchors.forEach(a=>{a.erased=true;a.node.visible=false;a.beam.visible=false})
    hooks.filter(h=>h.kind==='anchor'||h.kind==='boss').forEach(h=>h.active=false)
  }

  function updateWorld(time,dt,playerPos){
    // Globe spin decay
    if(globeSpin>.2){
      globeOrb.rotation.y+=globeSpin*dt
      globeSpin=T.MathUtils.damp(globeSpin,.25,1.4,dt)
    }else globeOrb.rotation.y+=dt*.25

    // Stapler spring kick decay
    if(staplerPad.kick>0){
      staplerPad.kick=max(0,staplerPad.kick-dt*4)
      staplerPad.top.rotation.x=-sin(staplerPad.kick*PI)*.55
    }

    // Portals shimmer
    portalIn.rotation.z=time*1.8
    portalOut.rotation.z=-time*2.0

    // 2D Notebook Doodle Slimes patrol
    for(const d of doodles2D){
      d.x+=d.dir*d.speed*dt
      if(d.x>d.maxX){d.x=d.maxX;d.dir=-1}
      if(d.x<d.minX){d.x=d.minX;d.dir=1}
      d.node.position.set(d.x,d.y+abs(sin(time*7))*.14,-3.95)
    }

    // Paper Bridges origami unfold animation!
    for(const b of paperBridges){
      b.pen.position.y=2.75+sin(time*3)*.18
      b.pen.rotation.y=time*1.8
      if(b.built&&b.fold<1){
        b.fold=min(1,b.fold+dt*2.4)
        b.mesh.scale.set(1,1,max(.05,b.fold))
      }
    }

    // Boss Ink Tornado & Ink Anchors
    let remainingAnchors=0
    for(const a of inkAnchors){
      a.node.visible=!a.erased
      a.beam.visible=!a.erased
      const h=hooks.find(k=>k.id==='ink-'+a.id)
      if(!a.erased){
        remainingAnchors++
        a.pos.y=a.baseY+sin(time*2.6+a.id*2)*.24
        a.node.position.y=a.pos.y
        a.node.rotation.y=time*1.8
        if(h){h.active=true;h.pos.copy(a.pos);h.node.position.copy(a.pos)}
      }else if(h)h.active=false
    }
    const bh=hooks.find(h=>h.id==='boss-clasp')
    if(bh)bh.active=!bossDefeated&&remainingAnchors===0

    if(!bossDefeated){
      tornadoRings.forEach((r,i)=>{
        r.rotation.z=time*(2.4+i*.5)*(i%2?1:-1)
        r.position.x=sin(time*3+i)*.22
      })
      const inArena=playerPos&&hypot(playerPos.x-arena.x,playerPos.z-arena.z)<11.5&&playerPos.y>7.6
      if(inArena){
        waveTimer-=dt
        if(waveTimer<=0&&waveRadius<0){
          waveRadius=1.8
          waveTimer=4.8
          inkWaveMesh.visible=true
        }
      }
      if(waveRadius>0){
        waveRadius+=dt*5.5
        inkWaveMesh.scale.setScalar(waveRadius)
        if(waveRadius>9.6){waveRadius=-1;inkWaveMesh.visible=false}
      }
    }else{
      scene.background.lerp(goldenBg,1-Math.exp(-2.5*dt))
      scene.fog.color.copy(scene.background)
    }

    // Grapple hooks & Stars & Photo bob
    for(const h of hooks){
      h.node.visible=h.active
      if(h.active){h.ring.rotation.y=time*2.2;h.ring.rotation.x=sin(time*1.7)*.5}
    }
    for(const st of stars){
      st.node.visible=!st.collected
      if(!st.collected){st.node.position.y=st.baseY+sin(time*3.2+st.id)*.22;st.node.rotation.y=time*2.4}
    }
    if(photoFrame.visible)photoFrame.rotation.y=-PI/2+sin(time*1.5)*.16

    return {waveRadius,remainingAnchors}
  }

  return {
    solids,hooks,doodleWalls,paperBridges,stars,inkAnchors,platforms2D,doodles2D,
    arena,catPal,staplerPad,photoFrame,portalIn,portalOut,
    rulerRampAt,drawDiary,cycleLamp,spinGlobe,eraseWall,buildPaperBridge,setBossDefeated,updateWorld,
    get bossDefeated(){return bossDefeated}
  }
}
