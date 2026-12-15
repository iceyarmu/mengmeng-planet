import * as T from 'three'
import {group as G,box as B,ball as O,disc as D,paint} from './art.js'
import {makePostcardTexture} from './story-core.js'

const {sin,cos,abs,PI,max,min}=Math
const glowMat=(color,opacity=1)=>new T.MeshBasicMaterial({
  color,transparent:opacity<1,opacity,depthWrite:opacity===1
})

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

function makeWordBlock(parent,text,bgHex,fgHex){
  const tex=paint(c=>{
    c.fillStyle=bgHex;c.fillRect(0,0,512,512)
    c.strokeStyle='#fff4d6';c.lineWidth=22;c.strokeRect(20,20,472,472)
    c.fillStyle=fgHex;c.font='bold 180px sans-serif';c.textAlign='center'
    c.fillText(text,256,315)
  })
  const mat=new T.MeshStandardMaterial({map:tex,roughness:.4})
  const node=G(parent)
  const cube=new T.Mesh(new T.BoxGeometry(1.55,1.1,1.15),mat)
  cube.castShadow=true;cube.receiveShadow=true
  node.add(cube)
  O(node,glowMat(0xffe796,.24),0,0,0,1.05).castShadow=false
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
  // Sleek folded origami wings & fuselage
  const wingGeo=new T.BufferGeometry()
  wingGeo.setAttribute('position',new T.BufferAttribute(new Float32Array([
    0,0,1.6,  -1.45,.15,-1.1,  -.18,.02,-.95,
    0,0,1.6,  .18,.02,-.95,   1.45,.15,-1.1,
    0,0,1.6,  -.18,.02,-.95,  0,-.42,-.8,
    0,0,1.6,  0,-.42,-.8,     .18,.02,-.95
  ]),3))
  wingGeo.computeVertexNormals()
  const mesh=new T.Mesh(wingGeo,cream)
  mesh.castShadow=true
  root.add(mesh)
  // Crimson ribbon stripe down the origami fuselage + golden nose star
  B(root,red,0,.06,.1,.22,.05,1.9,.01)
  O(root,glowMat(0xffe385),0,.08,1.55,.15).castShadow=false
  // Trailing sparkles
  const trail=[]
  for(let i=0;i<6;i++){
    const sp=O(root,glowMat(i%2?0xffe488:0xff8da6,.75),0,-.05,-1.3-i*.42,.13-i*.015)
    sp.castShadow=false
    trail.push(sp)
  }
  root.visible=false
  return {root,trail}
}

export function buildStorybookWorld(){
  const scene=new T.Scene()
  scene.background=new T.Color(0x1f1c36)
  scene.fog=new T.FogExp2(0x211e39,.011)

  const solids=[]
  const hooks=[]
  const buttons=[]
  const addSolid=(x,z,w,d,h,low=0,tag='')=>{
    const b=new T.Box3(new T.Vector3(x-w/2,low,z-d/2),new T.Vector3(x+w/2,h,z+d/2))
    b.tag=tag
    solids.push(b)
    return b
  }

  // ===== Warm Study Room Lighting =====
  const hemi=new T.HemisphereLight(0xf6e6ff,0xd6a584,1.38)
  scene.add(hemi)
  const dir=new T.DirectionalLight(0xffecd0,1.45)
  dir.position.set(-14,26,14)
  dir.castShadow=true;dir.shadow.mapSize.set(2048,2048)
  Object.assign(dir.shadow.camera,{left:-24,right:24,top:22,bottom:-22,far:70})
  dir.shadow.normalBias=.03
  scene.add(dir)

  const deskLampLight=new T.PointLight(0xffcb78,128,32,1.35)
  deskLampLight.position.set(-10.5,8.5,3.2)
  scene.add(deskLampLight)

  // ===== GIANT CARVED HONEY-OAK STUDY DESK SURFACE (34 x 24, y=0) =====
  const deskTex=paint(c=>{
    c.fillStyle='#a8714e';c.fillRect(0,0,512,512)
    c.fillStyle='#966242'
    for(let y=0;y<512;y+=32)c.fillRect(0,y,512,5)
    c.fillStyle='rgba(255,226,184,0.09)'
    for(let i=0;i<24;i++)c.fillRect(0,(i*23)%512,512,8)
  })
  deskTex.wrapS=deskTex.wrapT=T.RepeatWrapping;deskTex.repeat.set(3,2)
  const deskTop=B(scene,new T.MeshStandardMaterial({map:deskTex,roughness:.72}),0,-.35,0,34,.7,24,.15)
  deskTop.castShadow=false

  // Soft forest-green leather desk blotter mat under the storybook!
  B(scene,0x274c46,0,.02,-1.2,17.6,.04,11.6,.04).castShadow=false
  B(scene,0xdcb162,0,.01,-1.2,17.9,.03,11.9,.04).castShadow=false

  // Cozy Study Back Wall, Starlit Beijing Window & Background Bookshelves!
  B(scene,0x353159,0,10,-12.4,42,24,.6,0).castShadow=false
  const win=G(scene,0,9.5,-11.9)
  const winTex=paint(c=>{
    const g=c.createLinearGradient(0,0,0,512)
    g.addColorStop(0,'#0e1338');g.addColorStop(.68,'#2c3878');g.addColorStop(1,'#615c9c')
    c.fillStyle=g;c.fillRect(0,0,512,512)
    c.fillStyle='#fff6d4'
    for(let i=0;i<90;i++)c.fillRect((i*73)%512,(i*i*47)%310,2+(i%2),2+(i%2))
    c.shadowColor='#ffe6aa';c.shadowBlur=38;c.fillStyle='#fff4cc'
    c.beginPath();c.arc(370,120,42,0,PI*2);c.fill();c.shadowBlur=0
    c.fillStyle='#1d1f42'
    c.fillRect(0,370,512,150)
    for(let i=0;i<5;i++){
      const rx=30+i*102
      c.beginPath();c.moveTo(rx-12,375);c.lineTo(rx+42,330);c.lineTo(rx+96,375);c.closePath();c.fill()
      c.fillStyle='#ffcf78';c.fillRect(rx+28,392,28,34);c.fillStyle='#1d1f42'
    }
  })
  win.add(new T.Mesh(new T.PlaneGeometry(16,9.5),new T.MeshBasicMaterial({map:winTex})))
  for(const fx of [-8,0,8])B(win,0xfff0d2,fx,0,.15,.28,9.6,.24).castShadow=false
  for(const fy of [-4.75,0,4.75])B(win,0xfff0d2,0,fy,.15,16.3,.28,.24).castShadow=false

  for(const sx of [-15.5,15.5]){
    const sh=G(scene,sx,6,-11.2)
    B(sh,0x6e4434,0,0,0,9.5,13,1.8,.12).castShadow=false
    for(let r=0;r<3;r++){
      B(sh,0x9e6749,0,-3.5+r*3.5,.2,8.8,.3,1.8,0).castShadow=false
      for(let i=0;i<8;i++){
        B(sh,[0xd95f66,0x49a69d,0xffc355,0x748ce0,0xf093b0][(i+r)%5],-3.5+i*1.0,-2.1+r*3.5,.2,.72,2.1,1.4,.05).castShadow=false
      }
    }
  }

  // Tipped-over Vintage Glass Inkwell near the left side of the book (storytelling detail!)
  const inkBottle=G(scene,-8.8,.42,-5.6)
  inkBottle.rotation.z=1.35;inkBottle.rotation.y=.4
  B(inkBottle,0x2b2442,0,0,0,1.0,1.1,1.0,.18)
  D(inkBottle,0x453b63,0,.72,0,.32,.4)
  D(scene,new T.MeshStandardMaterial({color:0x1b1429,roughness:.12}),-7.6,.05,-5.3,.95,.03).castShadow=false

  // ===== CENTERPIECE: GIANT OPEN 3D TILTABLE & FLIPPABLE STORYBOOK! =====
  const bookCenter={x:0,y:.38,z:-1.2}
  const bookW=14.8,bookD=9.2
  const bookTiltPivot=G(scene,bookCenter.x,bookCenter.y,bookCenter.z)
  // Burgundy leather hard cover & brass corner clasps
  B(bookTiltPivot,0x6e1f33,0,-.18,0,bookW+.7,.36,bookD+.7,.12)
  B(bookTiltPivot,0x4a1220,0,-.12,0,.6,.42,bookD+.8,.08)
  for(const sx of [-1,1])for(const sz of [-1,1]){
    B(bookTiltPivot,0xe5b858,sx*(bookW/2+.22),-.15,sz*(bookD/2+.22),.7,.4,.7,.06).castShadow=false
  }
  // Layered cream parchment pages
  B(bookTiltPivot,0xfdf5e2,-bookW/4,.14,0,bookW/2-.15,.32,bookD-.1,.06)
  B(bookTiltPivot,0xfdf5e2,bookW/4,.14,0,bookW/2-.15,.32,bookD-.1,.06)

  // Physical Wooden Tilt Wedges underneath the Left & Right edges of the book!
  const wedgeGeo=new T.CylinderGeometry(.55,.85,1.8,3)
  wedgeGeo.rotateZ(PI/2)
  const wedgeMat=new T.MeshStandardMaterial({color:0xd99959,roughness:.6})
  const wedgeL=new T.Mesh(wedgeGeo,wedgeMat)
  wedgeL.position.set(-5.8,.62,-1.2);wedgeL.visible=false;scene.add(wedgeL)
  const wedgeR=new T.Mesh(wedgeGeo,wedgeMat)
  wedgeR.position.set(5.8,.62,-1.2);wedgeR.visible=false;scene.add(wedgeR)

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
  flipSheet.rotation.x=-PI/2
  flipSheet.position.x=bookW/4
  flipPivot.add(flipSheet)
  flipPivot.visible=false

  // Glowing 3D Sentence Word Slot Marker along north edge of book
  const slotMarker=G(bookTiltPivot,0,.44,-bookD/2+.95)
  const slotRing=new T.Mesh(new T.TorusGeometry(.88,.08,8,28),glowMat(0xffe178,.9))
  slotRing.rotation.x=PI/2
  slotMarker.add(slotRing)

  // Subtle Tilt Edge Arrows shown ONLY on Page 2 when tilting is relevant!
  const tiltHintL=O(scene,glowMat(0x88f2ff,.85),-7.9,.9,-1.2,.32,.32,.32)
  const tiltHintR=O(scene,glowMat(0x88f2ff,.85),7.9,.9,-1.2,.32,.32,.32)
  tiltHintL.castShadow=tiltHintR.castShadow=false
  tiltHintL.visible=tiltHintR.visible=false

  // 3D Pop-Up Origami Rainbow Paper Bridge (STRICTLY visible ONLY on Page 3!)
  const origamiBridge=G(bookTiltPivot,0,.35,.9)
  origamiBridge.visible=false

  // 3D Starlight Origami Jetliner & Boarding Pass for the Logically Airtight Finale!
  const paperPlane=makeOrigamiPlane(scene)
  const boardingPass=G(scene,0,2.5,3.5)
  B(boardingPass,0xfff7e0,0,0,0,1.6,.06,.85,.02)
  B(boardingPass,0xc81f38,-.48,.04,0,.42,.02,.76,0)
  boardingPass.visible=false

  // ===== SCULPTED 3D DESK LANDMARKS =====

  // 1) GIANT COLORED PENCIL FOREST MUG (-12.0, 0, -4.5) -> Word Block #1 【敞开】 & Button #3!
  const mug=G(scene,-12.0,0,-4.5)
  D(mug,0x58a8a8,0,2.1,0,2.5,4.2)
  D(mug,0x3c7d7d,0,4.15,0,2.2,.2)
  addSolid(-12.0,-4.5,4.8,4.8,4.25,0,'pencilMug')
  const pCols=[0xf2646b,0xffc24d,0x66c99b,0x6ea6f5,0xc68cf2,0xff96b8]
  for(let i=0;i<6;i++){
    const a=i*PI/3,px=cos(a)*1.4,pz=sin(a)*1.4,ph=6.2+(i%3)*1.1
    D(mug,pCols[i],px,ph/2,pz,.44,ph)
    const cone=new T.Mesh(new T.ConeGeometry(.44,1.1,6),new T.MeshStandardMaterial({color:0xf3d4a6}))
    cone.position.set(px,ph+.55,pz);mug.add(cone)
    const tip=new T.Mesh(new T.ConeGeometry(.16,.38,6),new T.MeshStandardMaterial({color:pCols[i]}))
    tip.position.set(px,ph+.98,pz);mug.add(tip)
  }
  B(scene,0xf07f8d,-10.2,.75,.8,3.6,1.5,3.2,.14)
  addSolid(-10.2,.8,3.6,3.2,1.52)
  B(scene,0x6db9d6,-11.5,1.5,-1.2,3.4,3.0,3.0,.14)
  addSolid(-11.5,-1.2,3.4,3.0,3.02)

  // 2) ROTATING VINTAGE BRASS WORLD GLOBE (+12.0, 0, -5.2) -> Unlocks Word Block #2 【晴空】 & Polaroid #1!
  const globeBase=G(scene,12.0,0,-5.2)
  D(globeBase,0x7d4c34,0,.35,0,2.1,.7)
  D(globeBase,0xe8b959,0,1.2,0,.28,1.5)
  const globeArc=new T.Mesh(new T.TorusGeometry(2.45,.14,10,32,PI),new T.MeshStandardMaterial({color:0xe8b959,metalness:.45}))
  globeArc.position.set(0,3.7,0);globeArc.rotation.z=-PI/2+.22;globeBase.add(globeArc)
  const globeTex=paint(c=>{
    c.fillStyle='#3c84bd';c.fillRect(0,0,512,512)
    c.fillStyle='#78c47e'
    c.beginPath();c.ellipse(160,180,95,70,.3,0,PI*2);c.fill()
    c.beginPath();c.ellipse(360,340,70,55,-.2,0,PI*2);c.fill()
    c.strokeStyle='#ff4f6e';c.lineWidth=14;c.setLineDash([18,12])
    c.beginPath();c.moveTo(350,335);c.quadraticCurveTo(280,220,185,175);c.stroke()
  })
  const globeSphere=new T.Mesh(
    new T.SphereGeometry(2.1,28,20),
    new T.MeshStandardMaterial({map:globeTex,roughness:.45})
  )
  globeSphere.position.set(0,3.7,0);globeSphere.castShadow=true
  globeBase.add(globeSphere)
  addSolid(12.0,-5.2,4.4,4.4,5.8,0,'globe')
  const deskPhoto=makePolaroid3D(scene,14.8,1.0,-7.8,makePostcardTexture('boarding-pass'),-.65)

  // 3) WARM BRASS GOOSENECK DESK LAMP (-12.5, 0, 5.4)
  const lampBase=G(scene,-12.5,0,5.4)
  D(lampBase,0xd9a84c,0,.28,0,1.8,.56)
  D(lampBase,0xd9a84c,0,3.5,0,.22,6.6)
  const lampShade=new T.Mesh(new T.ConeGeometry(2.0,1.8,24),new T.MeshStandardMaterial({color:0x327a66,roughness:.35}))
  lampShade.position.set(1.2,6.8,-1.0);lampShade.rotation.z=-.52;lampBase.add(lampShade)
  O(lampBase,glowMat(0xffe796),1.5,6.2,-1.2,.62).castShadow=false
  addSolid(-12.5,5.4,3.4,3.4,1.2)

  // 4) BOUNCY CORAL STAPLER CATAPULT (+10.2, 0, 5.4) + DICTIONARY MOUNTAIN (+13.2, 4.8, 1.6)!
  const stapler=G(scene,10.2,0,5.4)
  B(stapler,0xdce4ee,0,.2,0,2.8,.4,1.3,.08)
  const staplerTop=B(stapler,0xf26b7a,0,.62,0,2.6,.48,1.2,.14)
  addSolid(10.2,5.4,2.8,1.4,.9,0,'stapler')

  B(scene,0x49659e,13.2,1.1,1.6,4.4,2.2,5.2,.14)
  B(scene,0xc7545a,13.2,3.1,1.6,4.0,1.8,4.6,.14)
  B(scene,0xfff2d2,13.2,4.45,1.6,3.7,.9,4.2,.1)
  addSolid(13.2,1.6,4.4,5.2,4.92,0,'dictionary')

  // 5) WATERCOLOR PAINTBOX EASEL (+10.2, 0, -0.8) -> Opens True Bridge Sketchpad once Page 3 Clear!
  const paintbox=G(scene,10.2,0,-.8)
  B(paintbox,0xfff8eb,0,.28,0,2.4,.56,3.8,.12)
  const swatches=[0xff5c77,0xffb84d,0x52c794,0x4fa3ff,0xb075ff]
  swatches.forEach((col,i)=>{
    D(paintbox,col,-.45,.58,-1.2+i*.6,.26,.12)
    D(paintbox,0xfff3d8,.45,.58,-1.2+i*.6,.24,.08)
  })
  addSolid(10.2,-.8,2.4,3.8,.62,0,'paintbox')

  // 6) HALF-OPEN DESK DRAWER SHELF (0, 0, 10.2) -> Low crawl gap (1.18m) for Plush Ball Button #5!
  B(scene,0x855238,0,2.2,10.2,8.4,2.0,3.0,.14)
  addSolid(0,10.2,8.4,3.0,3.2,1.18,'drawerOverhang')
  for(const lx of [-3.9,3.9]){
    B(scene,0x6e422b,lx,.6,10.2,.5,1.2,2.8,0)
    addSolid(lx,10.2,.5,2.8,1.2)
  }

  // ===== 2 CARRYABLE 3D GOLDEN WORD BLOCKS! =====
  const wordOpen=makeWordBlock(scene,'敞开','#ffd66b','#5c2618')
  wordOpen.position.set(-12.0,4.9,-4.5)
  const wordClear=makeWordBlock(scene,'晴空','#7ce8ff','#143659')
  wordClear.position.set(13.2,5.6,1.6)
  wordClear.visible=false

  // ===== 3D DESK HOOKS (White Hoodie Strings!) =====
  function addHook(id,x,y,z,kind,label,radius=9.5){
    const node=G(scene,x,y,z)
    O(node,glowMat(0x9cf0ff),0,0,0,.26).castShadow=false
    const ring=new T.Mesh(new T.TorusGeometry(.52,.075,8,24),glowMat(0xfff1a8,.92))
    node.add(ring)
    hooks.push({id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius})
  }
  addHook('pencil-swing',-11.2,6.2,-3.0,'swing','白帽绳荡上彩色铅笔筒顶',10.0)
  addHook('dict-swing',11.8,6.6,2.2,'swing','白帽绳荡上辞典山顶',10.5)

  // ===== 3 HIDDEN RED-RIBBON BUTTONS ON 3D DESK (IDs 3, 4, 5) =====
  const deskBtnSpecs=[
    {id:3,x:-12.0,y:6.6,z:-4.5,label:'彩色铅笔森林顶部的红丝带纽扣'},
    {id:4,x:13.2,y:5.8,z:2.9,label:'精装大辞典山顶的红丝带纽扣'},
    {id:5,x:0,y:.58,z:10.0,label:'书桌抽屉暗缝里的红丝带纽扣（缩球钻进来！）'}
  ]
  for(const sp of deskBtnSpecs){
    const mesh=makeButtonToken(scene,sp.x,sp.y,sp.z)
    buttons.push({...sp,baseY:sp.y,mesh,collected:false})
  }

  let flipProg=0,flipping=false,staplerSquash=0,curTilt=0,lampMood=0

  function triggerPageFlip(){
    flipping=true;flipProg=0;flipPivot.visible=true
  }
  function triggerStaplerBounce(){staplerSquash=1}
  function cycleLampMood(){
    lampMood=(lampMood+1)%3
    const cols=[0xffcb78,0x9ee0ff,0xff9cb4]
    const bgs=[0x1f1c36,0x152242,0x2e1e3b]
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
      const px=-3.2+t*6.4
      const py=Math.max(.18,(.55-profile[Math.min(profile.length-1,Math.floor(t*(profile.length-1)))]/640)*3.8)
      B(origamiBridge,cols[i%cols.length],px,py,0,.42,.18,1.5,.04)
    }
  }

  // Exact 3D Sloped Surface Height on the Open Storybook (Zero Clipping When Tilted!)
  function bookSurfaceAt(x,z){
    const dx=x-bookCenter.x,dz=z-bookCenter.z
    if(abs(dx)>bookW/2+.25||abs(dz)>bookD/2+.25)return null
    // Pivot sits at y = 0.38 + abs(curTilt)*1.15 (elevated cleanly when propped on a wooden wedge!)
    const lift=abs(curTilt)*3.4
    const y=bookCenter.y+lift+.34+dx*Math.tan(curTilt)
    return {y,tilt:curTilt}
  }

  return {
    scene,solids,hooks,buttons,
    bookCenter,bookW,bookD,bookTiltPivot,pageCanvas,pageCtx,pageTex,
    wordOpen,wordClear,globeSphere,deskPhoto,slotRing,origamiBridge,
    paperPlane,boardingPass,
    triggerPageFlip,triggerStaplerBounce,cycleLampMood,rebuildOrigamiBridge,bookSurfaceAt,
    get curTilt(){return curTilt},
    update(t,dt,st){
      // Smooth 3D Book Tilt (-1 = Left tilt [right wedge], 0 = flat, +1 = Right tilt [left wedge])
      const targetTilt=-st.bookTilt*.21
      curTilt=T.MathUtils.damp(curTilt,targetTilt,5.5,dt)
      bookTiltPivot.rotation.z=curTilt
      bookTiltPivot.position.y=bookCenter.y+abs(curTilt)*3.4

      // Show physical wooden wedge propping up the raised side of the book!
      wedgeL.visible=st.bookTilt>0
      wedgeR.visible=st.bookTilt<0

      // Tilt edge markers only glow on Page 2 when tilting is useful!
      const showTiltHints=st.page===1&&(!st.crateSwitchPressed||!st.buttons.includes(1))
      tiltHintL.visible=showTiltHints
      tiltHintR.visible=showTiltHints
      if(showTiltHints){
        tiltHintL.position.y=.9+sin(t*4)*.15
        tiltHintR.position.y=.9+cos(t*4)*.15
      }

      // STRICT per-page visibility for the 3D Origami Bridge (NEVER leaks onto Page 1 or Page 2!)
      origamiBridge.visible=(st.page===2&&!!st.bridgeProfile)

      // Smooth 3D Page Flip animation
      if(flipping){
        flipProg=min(1,flipProg+dt*2.4)
        flipPivot.rotation.z=flipProg*PI
        if(flipProg>=1){flipping=false;flipPivot.visible=false}
      }

      if(staplerSquash>0){
        staplerSquash=max(0,staplerSquash-dt*4)
        staplerTop.position.y=.62-staplerSquash*.24
      }

      globeSphere.rotation.y+=dt*(st.globeSpun?1.8:.28)

      wordOpen.visible=!st.wordOpenPlaced&&st.carrying!=='open'
      if(wordOpen.visible){wordOpen.rotation.y=t*1.8;wordOpen.position.y=4.95+sin(t*3)*.15}
      wordClear.visible=st.globeSpun&&!st.wordClearPlaced&&st.carrying!=='clear'
      if(wordClear.visible){wordClear.rotation.y=t*1.8;wordClear.position.y=5.65+sin(t*3)*.15}

      slotRing.scale.setScalar(1+.12*sin(t*4))
      slotRing.visible=st.in3D&&((st.page===0&&!st.wordOpenPlaced)||(st.page===2&&!st.wordClearPlaced))

      deskPhoto.visible=!st.photoDesk
      if(deskPhoto.visible)deskPhoto.rotation.y=-.65+sin(t*1.5)*.14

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
