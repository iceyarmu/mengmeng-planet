import * as T from 'three'
import {group as G,box as B,ball as O,disc as D,fastBox as FB,fastDisc as FD,paint} from './art.js'
import {createZoneManager,createShadowFollower,createInstancedBatch} from './world-stream.js'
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
  const ring=FD(root,new T.MeshStandardMaterial({color:0xd62442,emissive:0x660b1c,emissiveIntensity:.65,roughness:.35}),0,0,0,.44,.14)
  ring.rotation.x=PI/2
  root.add(new T.Mesh(new T.TorusGeometry(.42,.055,8,24),glowMat(0xffe194,.95)))
  for(const [dx,dy] of [[-.11,.11],[.11,.11],[-.11,-.11],[.11,-.11]]){
    O(root,0xffeac2,dx,dy,.06,.042).castShadow=false
  }
  return root
}

function makeWordBlock(parent,text,bgHex,fgHex){
  const tex=paint(c=>{
    c.fillStyle=bgHex;c.fillRect(0,0,512,512)
    c.strokeStyle='#fff4d6';c.lineWidth=22;c.strokeRect(20,20,472,472)
    c.fillStyle=fgHex;c.font='bold 180px sans-serif';c.textAlign='center'
    c.fillText(text,256,315)
  })
  const mat=new T.MeshStandardMaterial({map:tex,roughness:.4})
  const node=G(parent)
  const cube=new T.Mesh(new T.BoxGeometry(1.65,1.15,1.2),mat)
  cube.castShadow=true;cube.receiveShadow=true
  node.add(cube)
  O(node,glowMat(0xffe796,.24),0,0,0,1.1).castShadow=false
  return node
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

function makeOrigamiPlane(parent){
  const root=G(parent)
  const cream=new T.MeshStandardMaterial({color:0xfff7e6,roughness:.35,side:T.DoubleSide})
  const red=new T.MeshStandardMaterial({color:0xc81f38,roughness:.38,side:T.DoubleSide})
  const wingGeo=new T.BufferGeometry()
  wingGeo.setAttribute('position',new T.BufferAttribute(new Float32Array([
    0,0,1.8,  -1.65,.18,-1.25,  -.2,.02,-1.05,
    0,0,1.8,  .2,.02,-1.05,     1.65,.18,-1.25,
    0,0,1.8,  -.2,.02,-1.05,    0,-.48,-.9,
    0,0,1.8,  0,-.48,-.9,       .2,.02,-1.05,
  ]),3))
  wingGeo.computeVertexNormals()
  const mesh=new T.Mesh(wingGeo,cream)
  mesh.castShadow=true
  root.add(mesh)
  B(root,red,0,.07,.12,.24,.06,2.1,.01)
  O(root,glowMat(0xffe385),0,.1,1.72,.17).castShadow=false
  const trail=[]
  for(let i=0;i<7;i++){
    const sp=O(root,glowMat(i%2?0xffe488:0xff8da6,.78),0,-.05,-1.4-i*.46,.15-i*.015)
    sp.castShadow=false
    trail.push(sp)
  }
  root.visible=false
  return {root,trail}
}

export function buildStorybookWorld(){
  const scene=new T.Scene()
  scene.background=new T.Color(0x1b1936)
  scene.fog=new T.FogExp2(0x1d1a38,.0034)

  const stream=createZoneManager()
  const allSolids=[]
  const hooks=[]
  const buttons=[]
  const makeBox=(x,z,w,d,h,low=0,tag='')=>{
    const b=new T.Box3(new T.Vector3(x-w/2,low,z-d/2),new T.Vector3(x+w/2,h,z+d/2))
    b.tag=tag
    allSolids.push(b)
    return b
  }

  // ===== GRAND MINIATURE STUDY LIGHTING + SCROLLING HIGH-RES SHADOWS =====
  const hemi=new T.HemisphereLight(0xf6e6ff,0xd6a584,1.38)
  scene.add(hemi)
  const dir=new T.DirectionalLight(0xffecd0,1.45)
  dir.position.set(-22,38,24)
  dir.castShadow=true;dir.shadow.mapSize.set(2048,2048)
  dir.shadow.normalBias=.035
  scene.add(dir)
  const shadowFollower=createShadowFollower(dir,{halfSize:32,offset:new T.Vector3(-22,38,24),near:2,far:135})

  const deskLampLight=new T.PointLight(0xffcb78,165,54,1.25)
  deskLampLight.position.set(-16.5,11.5,6.0);scene.add(deskLampLight)
  const bookGlowLight=new T.PointLight(0xffe1a8,48,28,1.3)
  bookGlowLight.position.set(0,6.5,-1.2);scene.add(bookGlowLight)
  const eastGlobeLight=new T.PointLight(0x88dcff,46,34,1.35)
  eastGlobeLight.position.set(18.5,8.5,-6.5);scene.add(eastGlobeLight)

  // =========================================================================
  // PERMANENT MEGA-VISTA: CATHEDRAL-SCALE MINIATURE BEIJING STUDY ROOM & 3D NIGHT SKYLINE!
  // =========================================================================
  const vista=G(scene)

  // Monumental Carved Honey-Oak Architect's Study Desk (68 x 44, y=0) + Massive Oak Legs below!
  const deskTex=paint(c=>{
    c.fillStyle='#a8714e';c.fillRect(0,0,512,512)
    c.fillStyle='#966242'
    for(let y=0;y<512;y+=32)c.fillRect(0,y,512,5)
    c.fillStyle='rgba(255,226,184,0.09)'
    for(let i=0;i<24;i++)c.fillRect(0,(i*23)%512,512,8)
  })
  deskTex.wrapS=deskTex.wrapT=T.RepeatWrapping;deskTex.repeat.set(6,4)
  const deskMat=new T.MeshStandardMaterial({map:deskTex,roughness:.7})
  FB(vista,deskMat,0,-.45,2.0,68,.9,44).castShadow=false
  // Carved dark oak desk trim skirt & towering pedestal legs dropping down to the far study floor (y=-26)!
  FB(vista,0x6e432b,0,-2.0,2.0,66.6,2.2,42.6).castShadow=false
  for(const lx of [-28,28])for(const lz of [-15,19]){
    FB(vista,0x593421,lx,-14.5,lz,5.4,24,5.4).castShadow=false
  }
  // Distant warm carpeted study room floor far below (gives unmistakable *It Takes Two* tiny-scale depth!)
  FB(vista,0x2c2242,0,-26.5,5,150,.6,130).castShadow=false

  // Rich Forest-Green Leather Desk Blotter Mat with Golden Filigree Border under the Storybook!
  FB(vista,0x244a44,0,.025,-1.2,18.8,.05,12.4).castShadow=false
  FB(vista,0xdcb162,0,.01,-1.2,19.2,.03,12.8).castShadow=false

  // Vintage Travel Postage Stamps inlaid decoratively around the oak desk!
  const stampDefs=[
    [-25.5,14.5,'🇦🇺 SYD','#d64a62',-.18],
    [ 25.0,15.5,'✈️ PEK','#3c8cc9', .22],
    [-26.0,-14.0,'🧭 0°','#d99a3b', .12]
  ]
  for(const [sx,sz,txt,col,ry] of stampDefs){
    const stTex=paintRect(256,192,c=>{
      c.fillStyle='#fff6e2';c.fillRect(0,0,256,192)
      c.strokeStyle=col;c.lineWidth=10;c.setLineDash([12,8]);c.strokeRect(12,12,232,168);c.setLineDash([])
      c.fillStyle=col;c.font='bold 56px sans-serif';c.textAlign='center'
      c.fillText(txt,128,116)
    })
    const pm=new T.Mesh(new T.PlaneGeometry(3.4,2.55),new T.MeshBasicMaterial({map:stTex}))
    pm.rotation.set(-PI/2,ry,0);pm.position.set(sx,.04,sz);vista.add(pm)
  }

  // Cathedral Study Room Walls flanking the Towering 36m Arched North Window (z = -24)!
  const wallMat=new T.MeshStandardMaterial({color:0x322c54,roughness:.85})
  FB(vista,wallMat,-40,14,-24.5,44,68,1.5).castShadow=false
  FB(vista,wallMat, 40,14,-24.5,44,68,1.5).castShadow=false
  FB(vista,wallMat,0,38,-24.5,38,18,1.5).castShadow=false
  FB(vista,wallMat,0,-13,-24.5,38,24,1.5).castShadow=false
  FB(vista,wallMat,-58,14,15,1.5,68,90).castShadow=false
  FB(vista,wallMat, 58,14,15,1.5,68,90).castShadow=false

  // Sculpted White Timber Window Mullions & Billowing Sheer Moonlight Curtains (z = -23.5)!
  const winFrame=G(vista,0,14,-23.8)
  for(const fx of [-18,-6,6,18])FB(winFrame,0xfff0d2,fx,0,0,.65,30,.65).castShadow=false
  for(const fy of [-15,-5,5,15])FB(winFrame,0xfff0d2,0,fy,0,36.8,.65,.65).castShadow=false
  const sheerMat=new T.MeshStandardMaterial({color:0xdce6ff,transparent:true,opacity:.32,roughness:.9,side:T.DoubleSide})
  const curL=B(vista,sheerMat,-16.5,14,-22.5,5.2,30,.8,.2)
  const curR=B(vista,sheerMat, 16.5,14,-22.5,5.2,30,.8,.2)

  // ===== REAL 3D BEIJING MIDNIGHT SKYLINE & BIG DIPPER OUTSIDE THE 36m ARCHED WINDOW (Z: -34 -> -180)! =====
  const nightSky=G(vista,0,0,-28)
  const skyGradTex=paintRect(512,512,c=>{
    const g=c.createLinearGradient(0,0,0,512)
    g.addColorStop(0,'#080c26')
    g.addColorStop(.55,'#192354')
    g.addColorStop(.86,'#3f4482')
    g.addColorStop(1,'#6b5f9e')
    c.fillStyle=g;c.fillRect(0,0,512,512)
  })
  const skyBackdrop=new T.Mesh(new T.PlaneGeometry(240,140),new T.MeshBasicMaterial({map:skyGradTex}))
  skyBackdrop.position.set(0,32,-140);nightSky.add(skyBackdrop)

  // Glowing Crescent Moon & Starry Northern Sky Dome + Twinkling Big Dipper!
  O(nightSky,glowMat(0xfff5cc),26,34,-118,5.8).castShadow=false
  O(nightSky,glowMat(0xb0d4ff,.22),26,34,-118,12.2).castShadow=false
  const starItems=[]
  for(let i=0;i<140;i++){
    const sx=-95+((i*41)%190),sy=10+((i*23)%62),sz=-125-(i%3)*5
    const s=.28+(i%3)*.12
    starItems.push({x:sx,y:sy,z:sz,sx:s,sy:s,sz:s})
  }
  nightSky.add(createInstancedBatch(new T.SphereGeometry(1,5,5),glowMat(0xfff6d8),starItems))

  // Instanced 3D Beijing Rooftops, Curved Pavilions & Warm Lit Apartment Windows outside!
  const cityBoxes=[],cityWins=[]
  for(let i=0;i<26;i++){
    const bx=-92+i*7.4,bz=-38-(i%4)*20,bh=14+((i*17)%30),bw=5.2+(i%3)*1.4
    cityBoxes.push({x:bx,y:bh/2-14,z:bz,sx:bw,sy:bh,sz:bw})
    for(let wy=-6;wy<bh-18;wy+=3.8){
      if((i+Math.floor(wy))%2===0)cityWins.push({x:bx,y:wy,z:bz+bw*.52,sx:bw*.54,sy:.9,sz:.25})
    }
  }
  nightSky.add(createInstancedBatch(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0x1b1f42,roughness:.9}),cityBoxes))
  nightSky.add(createInstancedBatch(new T.BoxGeometry(1,1,1),glowMat(0xffd682,.88),cityWins))

  // ===== TOWERING INSTANCED CATHEDRAL LIBRARY BOOKCASES FLANKING THE STUDY ROOM! =====
  const shelfWood=new T.MeshStandardMaterial({color:0x5e3a29,roughness:.75})
  const plankWood=new T.MeshStandardMaterial({color:0x8c593e,roughness:.68})
  const bookCols=[0xd95f66,0x49a69d,0xffc355,0x748ce0,0xf093b0]
  const bookBuckets=bookCols.map(()=>[])

  const addGrandBookcase=(cx,cz,ry)=>{
    const bc=G(vista,cx,10,cz);bc.rotation.y=ry
    FB(bc,shelfWood,0,0,0,22,36,3.2).castShadow=false
    for(let r=0;r<6;r++){
      const sy=-13+r*5.2
      FB(bc,plankWood,0,sy,.4,21,.5,3.2).castShadow=false
      for(let i=0;i<16;i++){
        const lx=-9.2+i*1.22,bh=2.6+((i*3+r)%3)*.55
        const wp=new T.Vector3(lx,sy+bh/2+.25,.4).applyAxisAngle(new T.Vector3(0,1,0),ry).add(new T.Vector3(cx,10,cz))
        bookBuckets[(i+r)%5].push({x:wp.x,y:wp.y,z:wp.z,ry,sx:.88,sy:bh,sz:2.1})
      }
    }
  }
  addGrandBookcase(-32,-22.2,0)
  addGrandBookcase( 32,-22.2,0)
  addGrandBookcase(-55, -2.0,PI/2)
  addGrandBookcase( 55, -2.0,-PI/2)
  bookBuckets.forEach((items,i)=>{
    vista.add(createInstancedBatch(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:bookCols[i],roughness:.62}),items))
  })

  // Overhead Slowly Orbiting Miniature Brass Solar-System Planet Mobile (high above the study desk, y=24)!
  const mobile=G(vista,0,24,-2)
  FD(mobile,0xd9a84c,0,4,0,.22,8)
  O(mobile,glowMat(0xffe188),0,0,0,1.45).castShadow=false
  const mobileArms=[]
  const planetSpecs=[
    {r:7.5,col:0x66c2ff,sz:.95,spd:.32},
    {r:12.5,col:0xff8f78,sz:1.25,spd:-.22,ring:true},
    {r:17.5,col:0xc89eff,sz:1.05,spd:.16}
  ]
  for(const ps of planetSpecs){
    const arm=G(mobile)
    const track=new T.Mesh(new T.TorusGeometry(ps.r,.06,6,48),glowMat(0xffe094,.32))
    track.rotation.x=PI/2;arm.add(track)
    const pl=O(arm,ps.col,ps.r,0,0,ps.sz)
    pl.castShadow=false
    if(ps.ring){
      const satRing=new T.Mesh(new T.TorusGeometry(ps.sz*1.7,.14,6,24),new T.MeshStandardMaterial({color:0xffe094}))
      satRing.rotation.x=PI/2.4;satRing.position.set(ps.r,0,0);arm.add(satRing)
    }
    mobileArms.push({arm,spd:ps.spd})
  }

  // Warm Fairy String-Lights draping across the north library bookshelves!
  const fairyItems=[]
  for(let i=0;i<22;i++){
    const t=i/21
    const fx=-38+t*76,fy=22-sin(t*PI)*5.5,fz=-20.5
    fairyItems.push({x:fx,y:fy,z:fz,sx:.36,sy:.36,sz:.36})
  }
  vista.add(createInstancedBatch(new T.SphereGeometry(1,6,6),glowMat(0xffe69c,.95),fairyItems))

  // =========================================================================
  // CENTERPIECE: GIANT OPEN 3D TILTABLE, FLIPPABLE & POP-UP WORLD ATLAS!
  // =========================================================================
  const bookCenter={x:0,y:.38,z:-1.2}
  const bookW=15.4,bookD=9.6
  const bookTiltPivot=G(scene,bookCenter.x,bookCenter.y,bookCenter.z)
  B(bookTiltPivot,0x6e1f33,0,-.18,0,bookW+.8,.38,bookD+.8,.12)
  B(bookTiltPivot,0x4a1220,0,-.12,0,.65,.44,bookD+.9,.08)
  for(const sx of [-1,1])for(const sz of [-1,1]){
    B(bookTiltPivot,0xe5b858,sx*(bookW/2+.24),-.15,sz*(bookD/2+.24),.74,.42,.74,.06).castShadow=false
  }
  B(bookTiltPivot,0xfdf5e2,-bookW/4,.14,0,bookW/2-.15,.32,bookD-.1,.06)
  B(bookTiltPivot,0xfdf5e2, bookW/4,.14,0,bookW/2-.15,.32,bookD-.1,.06)

  // Physical Wooden Tilt Wedges underneath the Left & Right edges of the book!
  const wedgeGeo=new T.CylinderGeometry(.58,.88,2.0,3)
  wedgeGeo.rotateZ(PI/2)
  const wedgeMat=new T.MeshStandardMaterial({color:0xd99959,roughness:.6})
  const wedgeL=new T.Mesh(wedgeGeo,wedgeMat)
  wedgeL.position.set(-6.1,.64,-1.2);wedgeL.visible=false;scene.add(wedgeL)
  const wedgeR=new T.Mesh(wedgeGeo,wedgeMat)
  wedgeR.position.set( 6.1,.64,-1.2);wedgeR.visible=false;scene.add(wedgeR)

  // LIVE 1024 x 640 2D Storybook Canvas Surface mapped onto top of the open 3D book!!
  const pageCanvas=document.createElement('canvas')
  pageCanvas.width=1024;pageCanvas.height=640
  const pageCtx=pageCanvas.getContext('2d')
  const pageTex=new T.CanvasTexture(pageCanvas)
  pageTex.colorSpace=T.SRGBColorSpace
  const pageSurface=new T.Mesh(
    new T.PlaneGeometry(bookW-.2,bookD-.2),
    new T.MeshBasicMaterial({map:pageTex})
  )
  pageSurface.rotation.x=-PI/2
  pageSurface.position.set(0,.33,0)
  bookTiltPivot.add(pageSurface)

  // 3D Animated Flipping Page Sheet
  const flipPivot=G(bookTiltPivot,0,.35,0)
  const flipSheet=new T.Mesh(
    new T.PlaneGeometry(bookW/2-.15,bookD-.25),
    new T.MeshStandardMaterial({color:0xfff7e6,side:T.DoubleSide,roughness:.8})
  )
  flipSheet.rotation.x=-PI/2;flipSheet.position.x=bookW/4
  flipPivot.add(flipSheet);flipPivot.visible=false

  // Glowing 3D Sentence Word Slot Marker along north edge of book
  const slotMarker=G(bookTiltPivot,0,.44,-bookD/2+.95)
  const slotRing=new T.Mesh(new T.TorusGeometry(.92,.085,8,28),glowMat(0xffe178,.92))
  slotRing.rotation.x=PI/2;slotMarker.add(slotRing)

  // Subtle Tilt Edge Arrows shown ONLY on Page 2 when tilting is relevant!
  const tiltHintL=O(scene,glowMat(0x88f2ff,.88),-8.2,.95,-1.2,.34,.34,.34)
  const tiltHintR=O(scene,glowMat(0x88f2ff,.88), 8.2,.95,-1.2,.34,.34,.34)
  tiltHintL.castShadow=tiltHintR.castShadow=false
  tiltHintL.visible=tiltHintR.visible=false

  // ===== NEW: LUSH PER-PAGE 3D POP-UP PAPER CRAFT LANDMARKS (Rise right off the 3D Atlas in 3D view, gently tuck down in 2D view so 2D clarity is 100% spotless!) =====
  const popupRoot=G(bookTiltPivot,0,.34,0)

  // Page 1 Pop-Ups: Folded Paper Sydney Opera Sails (left margin) + 3D Paper Sea Gate (right) + Spilled Ink Puddle
  const popP1=G(popupRoot)
  const paperCream=new T.MeshStandardMaterial({color:0xfff9ec,roughness:.55})
  for(const [sx,sh] of [[-6.5,1.25],[-5.9,1.65],[-5.3,1.05]]){
    const sail=new T.Mesh(new T.ConeGeometry(.42,sh,4),paperCream)
    sail.position.set(sx,sh/2,-2.8);sail.rotation.y=.4;popP1.add(sail)
  }
  const popInkPuddle=FD(popP1,new T.MeshStandardMaterial({color:0x1b132b,roughness:.12}),-.8,.05,.6,1.25,.05)
  const popGateL=B(popP1,0x5a6887,3.3,1.15,.5,.55,2.2,.55,.06)
  const popGateR=B(popP1,0x5a6887,3.3,1.15,2.1,.55,2.2,.55,.06)
  const popGateBar=B(popP1,0xd6a64c,3.3,2.3,1.3,.65,.3,2.2,.05)

  // Page 2 Pop-Ups: 3D Golden 0° Equator Arch + 3D Sliding Miniature Crate + 3D Pop-Up Rainbow Clouds!
  const popP2=G(popupRoot)
  const eqArch=new T.Mesh(new T.TorusGeometry(4.2,.08,8,36,PI),glowMat(0xffe17d,.72))
  eqArch.rotation.y=PI/2;popP2.add(eqArch)
  const popCrate3D=B(popP2,0xb56d3e,-2.4,.55,1.5,1.15,1.0,1.05,.08)
  const popClouds2=G(popP2)
  O(popClouds2,0xffd6e8,.6,1.25,.8,.9,.35,.55)
  O(popClouds2,0xd8f5ff,4.2,2.15,-.4,1.35,.42,.65)

  // Page 3 Pop-Ups: 3D Storm Clouds / Rising Golden Sun + Mini Paper Control Tower!
  const popP3=G(popupRoot)
  const popStorm=G(popP3)
  for(let i=0;i<5;i++)O(popStorm,0x342c52,-1.6+i*.85,1.9+(i%2)*.45,-.4,.72,.52,.58)
  const popSun=O(popP3,glowMat(0xffe184,.9),0,2.5,-2.6,.95)
  popSun.castShadow=false
  const popTower=G(popP3,4.8,0,1.2)
  FB(popTower,0xdce6f7,0,.9,0,.55,1.8,.55)
  FB(popTower,0x5cb8e6,0,1.95,0,.85,.45,.85)

  // 3D Pop-Up Origami Rainbow Paper Bridge (STRICTLY visible ONLY on Page 3!)
  const origamiBridge=G(bookTiltPivot,0,.35,.9)
  origamiBridge.visible=false

  // 3D Starlight Origami Jetliner & Boarding Pass for the Finale!
  const paperPlane=makeOrigamiPlane(scene)
  const boardingPass=G(scene,0,2.5,5.5)
  B(boardingPass,0xfff7e0,0,0,0,1.7,.06,.9,.02)
  FB(boardingPass,0xc81f38,-.52,.04,0,.45,.02,.8)
  boardingPass.visible=false

  // =========================================================================
  // SCULPTED 3D MINIATURE DESK LANDMARKS (EXPANDED 68 x 44 ARCHITECT'S DESK!)
  // =========================================================================
  const deskGroup=G(scene)
  const deskSolids=[],deskHooks=[]
  const addSolid=(x,z,w,d,h,low=0,tag='')=>{const b=makeBox(x,z,w,d,h,low,tag);deskSolids.push(b);return b}
  function addHook(id,x,y,z,kind,label,radius=11.5){
    const node=G(deskGroup,x,y,z)
    O(node,glowMat(0x9cf0ff),0,0,0,.28).castShadow=false
    const ring=new T.Mesh(new T.TorusGeometry(.56,.08,8,24),glowMat(0xfff1a8,.95))
    node.add(ring)
    const hk={id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius}
    deskHooks.push(hk)
    hooks.push(hk)
    return hk
  }

  // --- WEST WING: Colored Pencil Forest Mug, Tipped Inkwell, Banker's Lamp & Reading Overlook ---
  // Tipped-over Vintage Glass Inkwell + Giant Brass Feather Quill (-11.0, 0, -6.4)
  const inkBottle=G(deskGroup,-11.0,.46,-6.4)
  inkBottle.rotation.z=1.35;inkBottle.rotation.y=.4
  B(inkBottle,0x2b2442,0,0,0,1.1,1.2,1.1,.18)
  FD(inkBottle,0x453b63,0,.78,0,.35,.45)
  FD(deskGroup,new T.MeshStandardMaterial({color:0x1b1429,roughness:.12}),-9.6,.05,-6.0,1.15,.03).castShadow=false
  // Elegant Brass Feather Quill leaning against the inkwell
  const quill=G(deskGroup,-12.4,2.0,-8.5);quill.rotation.set(.2,.4,-.55)
  FD(quill,0xfff3d8,0,0,0,.09,5.8)
  B(quill,0xf7c6d8,.35,1.2,0,.75,3.2,.08,.15)

  // 1) GIANT COLORED PENCIL FOREST MUG (-16.5, 0, -5.2) -> Word Block #1 【敞开】 & Button #3!
  const mug=G(deskGroup,-16.5,0,-5.2)
  FD(mug,0x58a8a8,0,2.2,0,2.7,4.4)
  FD(mug,0x3c7d7d,0,4.35,0,2.4,.2)
  addSolid(-16.5,-5.2,5.2,5.2,4.45,0,'pencilMug')
  const pCols=[0xf2646b,0xffc24d,0x66c99b,0x6ea6f5,0xc68cf2,0xff96b8]
  for(let i=0;i<6;i++){
    const a=i*PI/3,px=cos(a)*1.55,pz=sin(a)*1.55,ph=6.8+(i%3)*1.25
    FD(mug,pCols[i],px,ph/2,pz,.46,ph)
    const cone=new T.Mesh(new T.ConeGeometry(.46,1.15,6),new T.MeshStandardMaterial({color:0xf3d4a6}))
    cone.position.set(px,ph+.58,pz);mug.add(cone)
    const tip=new T.Mesh(new T.ConeGeometry(.17,.4,6),new T.MeshStandardMaterial({color:pCols[i]}))
    tip.position.set(px,ph+1.04,pz);mug.add(tip)
  }
  // Cascading Colorful Hardcover Book Steps climbing smoothly up to the Pencil Forest!
  B(deskGroup,0xf07f8d,-13.8,.75,1.6,4.0,1.5,3.6,.14)
  addSolid(-13.8,1.6,4.0,3.6,1.52,0,'bookStep')
  B(deskGroup,0x6db9d6,-15.5,1.55,-1.0,3.8,3.1,3.4,.14)
  addSolid(-15.5,-1.0,3.8,3.4,3.12,0,'bookStep')

  // 2) WARM BRASS GOOSENECK BANKER'S DESK LAMP (-20.0, 0, 7.6)
  const lampBase=G(deskGroup,-20.0,0,7.6)
  FD(lampBase,0xd9a84c,0,.32,0,2.2,.64)
  FD(lampBase,0xd9a84c,0,4.6,0,.26,8.8)
  const lampShade=new T.Mesh(new T.ConeGeometry(2.6,2.2,24),new T.MeshStandardMaterial({color:0x327a66,roughness:.32}))
  lampShade.position.set(1.6,9.2,-1.2);lampShade.rotation.z=-.52;lampBase.add(lampShade)
  O(lampBase,glowMat(0xffe796),2.0,8.4,-1.4,.75).castShadow=false
  addSolid(-20.0,7.6,4.2,4.2,1.3,0,'lampBase')

  // West Scenic Brass Magnifying Glass & Wooden Compass Overlook (-25.5, 0, -9.5)!
  const mag=G(deskGroup,-25.5,.35,-9.5);mag.rotation.y=.55
  const magRing=new T.Mesh(new T.TorusGeometry(2.4,.22,10,32),new T.MeshStandardMaterial({color:0xe5b858,metalness:.55,roughness:.28}))
  magRing.rotation.x=PI/2;mag.add(magRing)
  const magLens=new T.Mesh(new T.CylinderGeometry(2.3,2.3,.08,28),new T.MeshStandardMaterial({color:0xc8f2ff,transparent:true,opacity:.28,roughness:.05}))
  mag.add(magLens)
  FD(mag,0x6e432b,0,0,4.2,.36,4.2).rotation.x=PI/2

  // --- EAST WING: Watercolor Paintbox, Rotating World Globe Observatory, Stapler Catapult & Dictionary Mountain ---
  // 3) WATERCOLOR PAINTBOX EASEL (+12.4, 0, -1.0) -> Opens True Bridge Sketchpad once Page 3 Clear!
  const paintbox=G(deskGroup,12.4,0,-1.0)
  B(paintbox,0xfff8eb,0,.3,0,2.6,.6,4.2,.12)
  const swatches=[0xff5c77,0xffb84d,0x52c794,0x4fa3ff,0xb075ff]
  swatches.forEach((col,i)=>{
    FD(paintbox,col,-.48,.62,-1.35+i*.68,.28,.12)
    FD(paintbox,0xfff3d8,.48,.62,-1.35+i*.68,.26,.08)
  })
  // Paintbrushes resting beside the palette!
  const brush=G(paintbox,1.8,.25,0);brush.rotation.set(.1,.3,PI/2)
  FD(brush,0x9e5e3c,0,0,0,.12,4.6)
  addSolid(12.4,-1.0,2.6,4.2,.65,0,'paintbox')

  // 4) ROTATING VINTAGE BRASS WORLD GLOBE OBSERVATORY (+18.5, 0, -7.8) -> Unlocks 【晴空】 & Polaroid #1!
  const globeBase=G(deskGroup,18.5,0,-7.8)
  FD(globeBase,0x7d4c34,0,.45,0,2.6,.9)
  FD(globeBase,0xe8b959,0,1.5,0,.34,1.9)
  const globeArc=new T.Mesh(new T.TorusGeometry(3.05,.16,10,32,PI),new T.MeshStandardMaterial({color:0xe8b959,metalness:.5}))
  globeArc.position.set(0,4.6,0);globeArc.rotation.z=-PI/2+.22;globeBase.add(globeArc)
  const globeTex=paint(c=>{
    c.fillStyle='#3c84bd';c.fillRect(0,0,512,512)
    c.fillStyle='#78c47e'
    c.beginPath();c.ellipse(160,180,95,70,.3,0,PI*2);c.fill()
    c.beginPath();c.ellipse(360,340,70,55,-.2,0,PI*2);c.fill()
    c.strokeStyle='#ff4f6e';c.lineWidth=14;c.setLineDash([18,12])
    c.beginPath();c.moveTo(350,335);c.quadraticCurveTo(280,220,185,175);c.stroke()
  })
  const globeSphere=new T.Mesh(
    new T.SphereGeometry(2.65,28,20),
    new T.MeshStandardMaterial({map:globeTex,roughness:.42})
  )
  globeSphere.position.set(0,4.6,0);globeSphere.castShadow=true
  globeBase.add(globeSphere)
  addSolid(18.5,-7.8,5.4,5.4,7.4,0,'globe')
  const deskPhoto=makePolaroid3D(deskGroup,22.8,1.1,-10.5,makePostcardTexture('boarding-pass'),-.65)

  // 5) BOUNCY CORAL STAPLER CATAPULT (+14.6, 0, 7.2) + 3-TIER ENCYCLOPEDIA & DICTIONARY MOUNTAIN (+19.2, 5.15, 2.2)!
  const stapler=G(deskGroup,14.6,0,7.2)
  B(stapler,0xdce4ee,0,.22,0,3.2,.44,1.5,.08)
  const staplerTop=B(stapler,0xf26b7a,0,.66,0,3.0,.52,1.4,.14)
  addSolid(14.6,7.2,3.2,1.6,.94,0,'stapler')

  B(deskGroup,0x49659e,19.2,1.15,2.2,5.2,2.3,6.0,.14)
  B(deskGroup,0xc7545a,19.2,3.25,2.2,4.7,1.9,5.3,.14)
  B(deskGroup,0xfff2d2,19.2,4.68,2.2,4.3,.96,4.8,.1)
  addSolid(19.2,2.2,5.2,6.0,5.18,0,'dictionary')

  // East Scenic Miniature Brass Telescope aimed at the Arched Beijing Window (+26.5, 0, -12.5)!
  const scope=G(deskGroup,26.5,0,-12.5)
  for(const a of [0,2.1,4.2]){
    const leg=FD(scope,0x6e432b,cos(a)*.8,1.6,sin(a)*.8,.12,3.6)
    leg.rotation.set(sin(a)*.25,0,-cos(a)*.25)
  }
  const tube=FD(scope,0xe8b959,0,3.6,0,.38,4.2)
  tube.rotation.x=PI/2-.32

  // --- SOUTH FRONT APRON: Half-Open Oak Drawer Overhang (Ball Crawl Button #5!) + Bear Bookends ---
  B(deskGroup,0x855238,0,2.2,14.6,9.4,2.0,3.4,.14)
  addSolid(0,14.6,9.4,3.4,3.2,1.18,'drawerOverhang')
  for(const lx of [-4.4,4.4]){
    FB(deskGroup,0x6e422b,lx,.6,14.6,.55,1.2,3.2)
    addSolid(lx,14.6,.55,3.2,1.2)
  }
  // Golden Brass Ruler Ramp & Twin Carved Bear Bookends framing the South Desk!
  const ruler=B(deskGroup,0xe5b858,-9.2,.16,13.0,7.8,.22,1.6,.04)
  ruler.rotation.y=.18
  for(const sx of [-11.5,11.5]){
    B(deskGroup,0x6e432b,sx,1.6,14.6,1.6,3.2,2.4,.16)
    addSolid(sx,14.6,1.6,2.4,3.2,0,'bookend')
  }

  // ===== 2 CARRYABLE 3D GOLDEN WORD BLOCKS! =====
  const wordOpen=makeWordBlock(scene,'敞开','#ffd66b','#5c2618')
  wordOpen.position.set(-16.5,5.1,-5.2)
  const wordClear=makeWordBlock(scene,'晴空','#7ce8ff','#143659')
  wordClear.position.set(19.2,5.9,2.2)
  wordClear.visible=false

  // ===== 3D DESK HOOKS (White Hoodie Strings!) =====
  addHook('pencil-swing',-15.2,6.5,-3.6,'swing','白帽绳荡上彩色铅笔森林顶',12.0)
  addHook('dict-swing',   17.4,6.9, 3.0,'swing','白帽绳荡上精装辞典山顶',12.5)

  // ===== 3 HIDDEN RED-RIBBON BUTTONS ON 3D DESK (IDs 3, 4, 5) =====
  const deskBtnSpecs=[
    {id:3,x:-16.5,y:6.9, z:-5.2,label:'彩色铅笔森林顶部的红丝带纽扣'},
    {id:4,x: 19.2,y:6.15,z: 3.8,label:'精装大辞典山顶的红丝带纽扣'},
    {id:5,x:  0.0,y:.58, z:14.4,label:'书桌抽屉暗缝里的红丝带纽扣（缩球钻进来！）'}
  ]
  for(const sp of deskBtnSpecs){
    const mesh=makeButtonToken(scene,sp.x,sp.y,sp.z)
    buttons.push({...sp,baseY:sp.y,mesh,collected:false})
  }

  // Register Desk with Zone Manager (ready for uniform engine API)
  stream.register({
    id:'studyDesk',label:'小人国奇幻书房 · 橡木大书桌',
    zMin:-24,zMax:26,group:deskGroup,solids:deskSolids,hooks:deskHooks,alwaysVisible:true
  })

  // ===== TRUE WORLD-ANCHORED GOLDEN STUDY DUST MOTES (Fixed World Y + XZ Wrap — ZERO Jump Jitter!) =====
  const wrapCoord=(v,center,span)=>v-Math.round((v-center)/span)*span
  const motes=[]
  const moteGeo=new T.SphereGeometry(.09,6,6)
  const moteMat=glowMat(0xffe69c,.78)
  for(let i=0;i<72;i++){
    const m=new T.Mesh(moteGeo,moteMat)
    scene.add(m)
    motes.push({
      m,
      wx:(Math.random()-.5)*64,
      wy:1.5+Math.random()*16.0,
      wz:(Math.random()-.5)*44,
      ph:Math.random()*PI*2
    })
  }

  let flipProg=0,flipping=false,staplerSquash=0,curTilt=0,lampMood=0,popupScale=1

  function triggerPageFlip(){
    flipping=true;flipProg=0;flipPivot.visible=true
  }
  function triggerStaplerBounce(){staplerSquash=1}
  function cycleLampMood(){
    lampMood=(lampMood+1)%3
    const cols=[0xffcb78,0x9ee0ff,0xff9cb4]
    const bgs=[0x1b1936,0x142142,0x2c1d3b]
    deskLampLight.color.set(cols[lampMood])
    scene.background.set(bgs[lampMood])
    scene.fog.color.set(bgs[lampMood])
    return ['暖暖蜂蜜灯','清澈星夜蓝','柔粉晚霞光'][lampMood]
  }

  function rebuildOrigamiBridge(profile){
    origamiBridge.clear()
    if(!profile?.length)return
    const cols=[0xff6e8c,0xffbe59,0x68d49c,0x66b8ff,0xc28cff]
    const segs=18
    for(let i=0;i<segs;i++){
      const t=i/(segs-1)
      const px=-3.3+t*6.6
      const py=Math.max(.18,(.55-profile[Math.min(profile.length-1,Math.floor(t*(profile.length-1)))]/640)*3.8)
      B(origamiBridge,cols[i%cols.length],px,py,0,.44,.18,1.55,.04)
    }
  }

  // Exact 3D Sloped Surface Height on the Open Storybook (Zero Clipping When Tilted!)
  function bookSurfaceAt(x,z){
    const dx=x-bookCenter.x,dz=z-bookCenter.z
    if(abs(dx)>bookW/2+.3||abs(dz)>bookD/2+.3)return null
    const lift=abs(curTilt)*3.5
    const y=bookCenter.y+lift+.34+dx*Math.tan(curTilt)
    return {y,tilt:curTilt}
  }

  return {
    scene,stream,shadowFollower,
    solids:allSolids,hooks,buttons,
    bookCenter,bookW,bookD,bookTiltPivot,pageCanvas,pageCtx,pageTex,
    wordOpen,wordClear,globeSphere,deskPhoto,slotRing,origamiBridge,
    paperPlane,boardingPass,
    triggerPageFlip,triggerStaplerBounce,cycleLampMood,rebuildOrigamiBridge,bookSurfaceAt,
    get curTilt(){return curTilt},
    update(t,dt,st,focusPos){
      const focus=focusPos||new T.Vector3(0,1,4)
      stream.updateFocus(focus,t,dt,st,{wideView:true})
      shadowFollower.update(focus,dt)

      // Overhead miniature brass planet mobile slowly orbits!
      for(const ma of mobileArms)ma.arm.rotation.y+=dt*ma.spd
      curL.rotation.z=sin(t*.7)*.03
      curR.rotation.z=-sin(t*.7+.5)*.03

      // Smooth 3D Book Tilt (-1 = Left tilt [right wedge], 0 = flat, +1 = Right tilt [left wedge])
      const targetTilt=-st.bookTilt*.21
      curTilt=T.MathUtils.damp(curTilt,targetTilt,5.5,dt)
      bookTiltPivot.rotation.z=curTilt
      bookTiltPivot.position.y=bookCenter.y+abs(curTilt)*3.5

      wedgeL.visible=st.bookTilt>0
      wedgeR.visible=st.bookTilt<0

      // Tilt edge markers only glow on Page 2 when tilting is useful!
      const showTiltHints=st.page===1&&(!st.crateSwitchPressed||!st.buttons.includes(1))
      tiltHintL.visible=showTiltHints
      tiltHintR.visible=showTiltHints
      if(showTiltHints){
        tiltHintL.position.y=.95+sin(t*4)*.15
        tiltHintR.position.y=.95+cos(t*4)*.15
      }

      // Dynamic 3D Pop-Up Atlas Ornaments (fold cleanly flat when entering 2D overhead mode so 2D canvas stays 100% clear!)
      const targetPop=(st.in3D&&!flipping)?1:.001
      popupScale=T.MathUtils.damp(popupScale,targetPop,8,dt)
      popupRoot.visible=popupScale>.03
      popupRoot.scale.set(1,popupScale,1)
      popP1.visible=st.page===0
      popP2.visible=st.page===1
      popP3.visible=st.page===2
      if(popP1.visible){
        popInkPuddle.visible=!st.inkErased
        const openOff=st.wordOpenPlaced?.85:0
        popGateL.position.z=T.MathUtils.damp(popGateL.position.z,.5-openOff,5,dt)
        popGateR.position.z=T.MathUtils.damp(popGateR.position.z,2.1+openOff,5,dt)
        popGateBar.visible=!st.wordOpenPlaced
      }
      if(popP2.visible){
        const crateWorldX=((st.crateX/1024)-.5)*(bookW-.4)
        popCrate3D.position.x=crateWorldX
        popClouds2.visible=st.crateSwitchPressed
      }
      if(popP3.visible){
        popStorm.visible=!st.wordClearPlaced
        popStorm.position.x=sin(t*1.8)*.35
        popSun.visible=st.wordClearPlaced
        popSun.position.y=2.5+sin(t*2.4)*.15
      }

      // STRICT per-page visibility for the 3D Origami Bridge!
      origamiBridge.visible=(st.page===2&&!!st.bridgeProfile&&st.in3D)

      // Smooth 3D Page Flip animation
      if(flipping){
        flipProg=min(1,flipProg+dt*2.4)
        flipPivot.rotation.z=flipProg*PI
        if(flipProg>=1){flipping=false;flipPivot.visible=false}
      }

      if(staplerSquash>0){
        staplerSquash=max(0,staplerSquash-dt*4)
        staplerTop.position.y=.66-staplerSquash*.26
      }

      globeSphere.rotation.y+=dt*(st.globeSpun?1.8:.28)

      wordOpen.visible=!st.wordOpenPlaced&&st.carrying!=='open'
      if(wordOpen.visible){wordOpen.rotation.y=t*1.8;wordOpen.position.y=5.15+sin(t*3)*.15}
      wordClear.visible=st.globeSpun&&!st.wordClearPlaced&&st.carrying!=='clear'
      if(wordClear.visible){wordClear.rotation.y=t*1.8;wordClear.position.y=5.95+sin(t*3)*.15}

      slotRing.scale.setScalar(1+.12*sin(t*4))
      slotRing.visible=st.in3D&&((st.page===0&&!st.wordOpenPlaced)||(st.page===2&&!st.wordClearPlaced))

      deskPhoto.visible=!st.photoDesk
      if(deskPhoto.visible)deskPhoto.rotation.y=-.65+sin(t*1.5)*.14

      // World-anchored golden study dust motes (ZERO jump jitter!)
      const mcx=focus.x,mcz=focus.z
      for(const mt of motes){
        const wx=wrapCoord(mt.wx+sin(t*.4+mt.ph)*1.2,mcx,64)
        const wy=mt.wy+sin(t*1.0+mt.ph)*.55
        const wz=wrapCoord(mt.wz+cos(t*.35+mt.ph)*1.2,mcz,44)
        mt.m.position.set(wx,max(.8,wy),wz)
      }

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
