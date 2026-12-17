import * as T from 'three'
import {group as G,box as B,ball as O,disc as D,fastBox as FB,fastDisc as FD} from './art.js'
import {createZoneManager,createShadowFollower,createInstancedBatch} from './world-stream.js'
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
  const ring=FD(root,new T.MeshStandardMaterial({color:0xd62442,emissive:0x660b1c,emissiveIntensity:.65,roughness:.35}),0,0,0,.44,.14)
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

// Cozy Potted Indoor Olive / Fiddle-Leaf Tree for warm Beijing Home atmosphere!
function makeHomePlant(parent,x,y,z,s=1){
  const root=G(parent,x,y,z);root.scale.setScalar(s)
  FD(root,0xd9895b,0,.75,0,.85,1.5)
  FD(root,0xf2c89b,0,1.48,0,.95,.22)
  FD(root,0x6e442b,0,2.5,0,.2,2.4)
  for(const [dx,dy,dz,r,col] of [[0,3.9,0,1.15,0x499c62],[-.75,3.4,.55,.8,0x5cb874],[.8,3.5,-.4,.85,0x3f8a58],[.2,4.65,.3,.75,0x6ec982]]){
    O(root,col,dx,dy,dz,r,r*.88,r)
  }
  return root
}

// Warm Brass Standing Floor Lamp
function makeFloorLamp(parent,x,y,z){
  const root=G(parent,x,y,z)
  FD(root,0xc99642,0,.15,0,.95,.3)
  FD(root,0xd9a84c,0,2.9,0,.14,5.6)
  const shade=new T.Mesh(new T.CylinderGeometry(.75,1.35,1.65,24),glowMat(0xffe19c,.95))
  shade.position.set(0,5.9,0);root.add(shade)
  O(root,glowMat(0xffd780,.22),0,5.6,0,2.1).castShadow=false
  return root
}

// Ornate Antique Brass Clockwork Gear Platform (glows golden-amber when frozen by Pocket-Watch!)
function makeGearPlatform(parent,x,y,z,r=3.1,col=0xd9a148){
  const root=G(parent,x,y,z)
  const mat=new T.MeshStandardMaterial({color:col,emissive:0x593408,emissiveIntensity:.12,roughness:.32,metalness:.55})
  FD(root,mat,0,0,0,r,.5)
  for(let i=0;i<12;i++){
    const a=(i/12)*PI*2
    const t=FB(root,mat,cos(a)*(r+.26),0,sin(a)*(r+.26),.64,.46,.64)
    t.rotation.y=-a
  }
  FD(root,0xfff4cf,0,.28,0,r*.42,.09)
  const rim=new T.Mesh(new T.TorusGeometry(r*.72,.08,8,28),glowMat(0xffe394,.7))
  rim.rotation.x=PI/2;rim.position.y=.29;root.add(rim)
  return {root,mat,rim}
}

// Ornate Giant Brass Wall Clockwork Cog (decorative kinetic architecture!)
function makeWallCog(parent,x,y,z,r=4.2,col=0xc9923e){
  const root=G(parent,x,y,z);root.rotation.z=PI/2
  const mat=new T.MeshStandardMaterial({color:col,roughness:.35,metalness:.55})
  const ring=new T.Mesh(new T.TorusGeometry(r,.48,8,28),mat)
  ring.rotation.y=PI/2;root.add(ring)
  for(let i=0;i<6;i++){
    const a=(i/6)*PI
    const sp=FB(root,mat,0,0,0,.36,r*1.9,.42)
    sp.rotation.x=a
  }
  return root
}

// Giant Swinging Golden Clock Pendulum (FREEZABLE WITH T!)
function makePendulum(parent,x,pivotY,z,len=9.6){
  const pivot=G(parent,x,pivotY,z)
  FD(pivot,0xd9a148,0,-len*.5,0,.2,len)
  const bobMat=new T.MeshStandardMaterial({color:0xffce54,emissive:0x784408,emissiveIntensity:.2,roughness:.28,metalness:.55})
  const bob=FD(pivot,bobMat,0,-len,0,1.65,.48)
  bob.rotation.x=PI/2
  const ring=new T.Mesh(new T.TorusGeometry(1.7,.14,8,24),glowMat(0xffe9a3,.92))
  ring.position.set(0,-len,0);pivot.add(ring)
  return {pivot,bobMat,x,pivotY,z,len,wx:x,wy:pivotY-len}
}

// Ornate Glowing Crystal Chandelier (Chandelier #2 swings until frozen with T!)
function makeChandelier(parent,x,y,z){
  const root=G(parent,x,y,z)
  FD(root,0xe5b858,0,1.5,0,.16,3.0)
  const chRing=new T.Mesh(new T.TorusGeometry(1.75,.14,8,28),new T.MeshStandardMaterial({color:0xffd770,metalness:.58,roughness:.25}))
  chRing.rotation.x=PI/2;root.add(chRing)
  const chInner=new T.Mesh(new T.TorusGeometry(.95,.09,8,24),new T.MeshStandardMaterial({color:0xffe494,metalness:.5,roughness:.25}))
  chInner.rotation.x=PI/2;chInner.position.y=-.45;root.add(chInner)
  for(let i=0;i<8;i++){
    const a=(i/8)*PI*2
    O(root,glowMat(0xfff4bd,.96),cos(a)*1.75,-.16,sin(a)*1.75,.24).castShadow=false
  }
  return root
}

// Glowing Heart Pedestal for the 4-Hero Ensemble Stage (Index 3 = Hydraulic Brass Counterweight Scale!)
function makeHeartPedestal(parent,x,y,z,color,label,isScale=false){
  const root=G(parent,x,y,z)
  FD(root,0x6e4f3a,0,.18,0,isScale?2.25:1.9,.36)
  const topMat=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.28,roughness:.32,metalness:isScale?.4:.15})
  const pad=FD(root,topMat,0,isScale?.52:.4,0,isScale?1.85:1.55,.24)
  const ring=new T.Mesh(new T.TorusGeometry(isScale?1.95:1.62,.1,8,28),glowMat(color,.82))
  ring.rotation.x=PI/2;ring.position.y=.56;root.add(ring)
  const beam=new T.Mesh(
    new T.CylinderGeometry(1.35,1.35,7.5,20,1,true),
    new T.MeshBasicMaterial({color,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false})
  )
  beam.position.y=4.0;root.add(beam)
  if(isScale){
    // Engraved Brass Counterweight Sign beside Bear Brother's Heavy Scale!
    const sTex=paintRect(320,128,c=>{
      c.fillStyle='#3d2416';c.fillRect(0,0,320,128)
      c.strokeStyle='#ffd46b';c.lineWidth=8;c.strokeRect(6,6,308,116)
      c.fillStyle='#ffe28c';c.font='bold 34px sans-serif';c.textAlign='center'
      c.fillText('⚖️ 重压金心台',160,52)
      c.fillStyle='#fff6dc';c.font='bold 22px sans-serif'
      c.fillText('需熊哥哥放上金色大钟锤!',160,98)
    })
    const sign=new T.Mesh(new T.PlaneGeometry(3.6,1.44),new T.MeshBasicMaterial({map:sTex,side:T.DoubleSide}))
    sign.position.set(-2.7,1.6,1.5);sign.rotation.y=.35;root.add(sign)
  }
  return {root,pad,topMat,ring,beam,pos:new T.Vector3(x,y,z),color,label,isScale,lit:false}
}

export function buildReunionWorld(){
  const scene=new T.Scene()
  const skyPreDawn=new T.Color(0x272048)
  const skyFreeze=new T.Color(0x3a2c14)
  const skySunrise=new T.Color(0xffc996)
  scene.background=skyPreDawn.clone()
  scene.fog=new T.FogExp2(0x272048,.0026)

  const stream=createZoneManager()
  const allSolids=[]
  const hooks=[]
  const buttons=[]
  const updrafts=[]

  const makeBox=(x,z,w,d,h,low=0,tag='')=>{
    const b=new T.Box3(new T.Vector3(x-w/2,low,z-d/2),new T.Vector3(x+w/2,h,z+d/2))
    b.tag=tag
    allSolids.push(b)
    return b
  }

  // ===== WARM COZY BEIJING FAIRYTALE HOME LIGHTING + SCROLLING HIGH-RES SHADOWS =====
  const hemi=new T.HemisphereLight(0xffe9d4,0xb88668,1.55)
  scene.add(hemi)
  const sun=new T.DirectionalLight(0xffe2b5,1.55)
  sun.position.set(20,38,22)
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
  sun.shadow.normalBias=.035
  scene.add(sun)
  const shadowFollower=createShadowFollower(sun,{halfSize:36,offset:new T.Vector3(20,38,22),near:2,far:140})

  const sunriseLight=new T.PointLight(0xffcf7a,85,115,1.15)
  sunriseLight.position.set(0,14.0,-88.0);scene.add(sunriseLight)
  const foyerLight=new T.PointLight(0xffe3b0,75,58,1.25)
  foyerLight.position.set(0,13.5,18.0);scene.add(foyerLight)
  const eastLight=new T.PointLight(0xffd078,68,60,1.25)
  eastLight.position.set(24.5,14.5,-24.0);scene.add(eastLight)
  const westLight=new T.PointLight(0xe0b5ff,68,60,1.25)
  westLight.position.set(-23.5,8.5,-24.0);scene.add(westLight)

  // =========================================================================
  // PERMANENT MEGA-VISTA: GORGEOUS WARM CREAM-AND-GOLD BEIJING FAIRYTALE HOME!
  // (134m Long x 76m Wide, Arched Conservatory Skylight, Fairy-Light Canopy & 3D Sunrise!)
  // =========================================================================
  const vista=G(scene)

  // Warm Herringbone Honey-Oak Home Floor (76 x 136, Z: +36 -> -100)
  const floorTex=paintRect(512,512,c=>{
    c.fillStyle='#d4a679';c.fillRect(0,0,512,512)
    for(let y=0;y<512;y+=64){
      for(let x=0;x<512;x+=128){
        c.fillStyle=((x/128+y/64)%2===0)?'#ddb082':'#caa074'
        c.fillRect(x,y,126,61)
      }
      c.fillStyle='#a87c52';c.fillRect(0,y+61,512,3)
    }
  })
  floorTex.wrapS=floorTex.wrapT=T.RepeatWrapping;floorTex.repeat.set(9,16)
  FB(vista,new T.MeshStandardMaterial({map:floorTex,roughness:.58}),0,-.25,-32,76,.5,136).castShadow=false

  // Ornate Beijing Cream-Burgundy-Gold Woven Persian Runner Carpet (Z: +28 -> -82, 110m!)
  const rugTex=paintRect(512,512,c=>{
    c.fillStyle='#fff3dc';c.fillRect(0,0,512,512)
    c.strokeStyle='#b82e46';c.lineWidth=26;c.strokeRect(22,22,468,468)
    c.strokeStyle='#e0a448';c.lineWidth=10;c.strokeRect(54,54,404,404)
    c.fillStyle='rgba(224,164,72,0.22)'
    c.beginPath();c.arc(256,256,110,0,PI*2);c.fill()
    c.strokeStyle='#d4687a';c.lineWidth=6
    c.beginPath();c.arc(256,256,82,0,PI*2);c.stroke()
  })
  rugTex.wrapS=rugTex.wrapT=T.RepeatWrapping;rugTex.repeat.set(1,8)
  FB(vista,new T.MeshStandardMaterial({map:rugTex,roughness:.88}),0,.03,-27,11.2,.06,110).castShadow=false

  // Warm Cream-Ivory Wainscoting + Soft Dusk-Plum Upper Wallpaper + Honey-Walnut Molding!
  const wallLowerTex=paintRect(512,512,c=>{
    // Upper warm dusk-indigo wallpaper with golden subtle star-diamond pattern
    c.fillStyle='#3d345c';c.fillRect(0,0,512,310)
    c.fillStyle='rgba(255,224,158,0.08)'
    for(let i=0;i<8;i++)for(let j=0;j<5;j++)c.fillRect(i*64+26,j*62+22,10,10)
    // Honey-walnut chair rail
    c.fillStyle='#b88252';c.fillRect(0,305,512,18)
    // Warm cream-ivory beadboard wainscoting!
    c.fillStyle='#f2e2c9';c.fillRect(0,323,512,189)
    c.strokeStyle='#d6be9c';c.lineWidth=6
    for(let i=0;i<4;i++)c.strokeRect(i*128+14,340,100,148)
  })
  wallLowerTex.wrapS=wallLowerTex.wrapT=T.RepeatWrapping;wallLowerTex.repeat.set(6,1)
  const wallHomeMat=new T.MeshStandardMaterial({map:wallLowerTex,roughness:.76})
  const woodMat=new T.MeshStandardMaterial({color:0x8c5938,roughness:.58})
  const creamMat=new T.MeshStandardMaterial({color:0xf5e8d3,roughness:.72})
  const brassMat=new T.MeshStandardMaterial({color:0xe5b858,roughness:.3,metalness:.55})

  FB(vista,wallHomeMat,-37.5,12.5,-32,1.2,25,136)
  FB(vista,wallHomeMat, 37.5,12.5,-32,1.2,25,136)
  FB(vista,wallHomeMat,0,12.5,36.2,76,25,1.2)
  // North Conservatory Frame flanking the Colossal 42m x 22m Arched Sunrise Bay Window!
  FB(vista,wallHomeMat,-29.0,12.5,-97.0,18,25,1.2)
  FB(vista,wallHomeMat, 29.0,12.5,-97.0,18,25,1.2)
  FB(vista,creamMat,0,23.5,-97.0,42,3.6,1.2)

  // Glowing Twilight Side Windows + Honey-Oak Columns + Sweeping Overhead Conservatory Roof Ribs + Fairy-Light Canopy!
  const beamItems=[],colItems=[],fairyItems=[],sconceItems=[],sideWinItems=[]
  for(let z=26;z>=-86;z-=14){
    // Arched honey-oak roof trusses
    beamItems.push({x:0,y:24.2,z,sx:74,sy:1.0,sz:1.0})
    colItems.push({x:-36.2,y:12.0,z,sx:1.5,sy:24.0,sz:1.5})
    colItems.push({x: 36.2,y:12.0,z,sx:1.5,sy:24.0,sz:1.5})
    // Glowing arched twilight windows between side columns!
    if(z>-84){
      sideWinItems.push({x:-36.7,y:13.5,z:z-7,sx:.25,sy:9.5,sz:6.2})
      sideWinItems.push({x: 36.7,y:13.5,z:z-7,sx:.25,sy:9.5,sz:6.2})
    }
    // Warm fairy-light garland draping gracefully across the hall every 14m!
    for(let k=0;k<15;k++){
      const ft=k/14
      const fx=-34+ft*68
      const fy=22.4-sin(ft*PI)*3.8
      fairyItems.push({x:fx,y:fy,z,sx:.28,sy:.28,sz:.28})
    }
    // Nave cream-and-gold colonnade framing East & West Wings (z: +20 -> -58)
    if(z>=-58&&z<=20){
      colItems.push({x:-11.8,y:12.0,z,sx:1.15,sy:24.0,sz:1.15})
      colItems.push({x: 11.8,y:12.0,z,sx:1.15,sy:24.0,sz:1.15})
      sconceItems.push({x:-11.1,y:9.2,z,sx:.55,sy:.72,sz:.55})
      sconceItems.push({x: 11.1,y:9.2,z,sx:.55,sy:.72,sz:.55})
    }
  }
  vista.add(createInstancedBatch(new T.BoxGeometry(1,1,1),woodMat,beamItems))
  vista.add(createInstancedBatch(new T.BoxGeometry(1,1,1),creamMat,colItems))
  vista.add(createInstancedBatch(new T.SphereGeometry(1,6,6),glowMat(0xffe79e,.95),fairyItems))
  vista.add(createInstancedBatch(new T.SphereGeometry(1,8,6),glowMat(0xffd47a,.95),sconceItems))
  vista.add(createInstancedBatch(new T.BoxGeometry(1,1,1),glowMat(0x8899d4,.52),sideWinItems))

  // 4 Hanging Ornate Brass Chandeliers down the Central Nave!
  for(const cz of [14,-12,-38,-72]){
    makeChandelier(vista,0,19.8,cz).scale.setScalar(1.35)
  }

  // Cozy Built-In Home Bookcases + Potted Olive Trees + Warm Floor Lamps lining the Hall!
  const bcBooks=[]
  for(const bz of [24,2,-24,-48]){
    makeHomePlant(vista,-9.8,0,bz,1.05)
    makeHomePlant(vista, 9.8,0,bz,1.05)
  }
  for(const [lx,lz] of [[-9.6,29],[9.6,29],[-9.6,-62],[9.6,-62],[-15,-88],[15,-88]]){
    makeFloorLamp(vista,lx,0,lz)
  }
  // Instanced colorful home books on built-in north-flank library shelves
  for(const sx of [-28,28]){
    FB(vista,woodMat,sx,5.5,-95.5,14,11,1.6)
    for(let r=0;r<4;r++){
      for(let i=0;i<11;i++){
        bcBooks.push({x:sx-5.5+i*1.1,y:1.5+r*2.4,z:-94.7,sx:.72,sy:1.6+(i%2)*.3,sz:1.1})
      }
    }
  }
  vista.add(createInstancedBatch(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0xd66b6e,roughness:.6}),bcBooks))

  // ===== REAL 3D BEIJING DAWN SKYLINE, RISING GOLDEN SUN & VOLUMETRIC GOD-RAYS OUTSIDE BAY WINDOW! =====
  const dawnHorizon=G(vista,0,0,-102)
  const sunriseBgTex=paintRect(512,512,c=>{
    const g=c.createLinearGradient(0,0,0,512)
    g.addColorStop(0,'#26346e')
    g.addColorStop(.35,'#9e6088')
    g.addColorStop(.65,'#f79e79')
    g.addColorStop(.86,'#ffdc8a')
    g.addColorStop(1,'#fff9dc')
    c.fillStyle=g;c.fillRect(0,0,512,512)
  })
  const skyPanel=new T.Mesh(new T.PlaneGeometry(340,170),new T.MeshBasicMaterial({map:sunriseBgTex}))
  skyPanel.position.set(0,46,-155);dawnHorizon.add(skyPanel)

  const sunDisc=O(dawnHorizon,glowMat(0xfff7cc,.96),0,15,-120,22,22,6)
  sunDisc.castShadow=false
  const sunHalo=O(dawnHorizon,glowMat(0xffd27a,.28),0,15,-124,42,42,8)
  sunHalo.castShadow=false

  // Instanced 3D Beijing Skyline Towers & Warm Glowing Windows outside the Window!
  const bldgItems=[],winItems=[]
  for(let i=0;i<34;i++){
    const bx=-125+i*7.6,bz=-38-(i%4)*22,bh=14+((i*17)%32),bw=4.6+(i%3)*1.5
    bldgItems.push({x:bx,y:bh/2-8,z:bz,sx:bw,sy:bh,sz:bw})
    for(let wy=0;wy<bh-12;wy+=4.0){
      if((i+Math.floor(wy))%2===0)winItems.push({x:bx,y:wy,z:bz+bw*.52,sx:bw*.58,sy:.85,sz:.25})
    }
  }
  dawnHorizon.add(createInstancedBatch(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0x362d54,roughness:.9}),bldgItems))
  dawnHorizon.add(createInstancedBatch(new T.BoxGeometry(1,1,1),glowMat(0xffe194,.88),winItems))

  const dawnClouds=[]
  const cloudMat=glowMat(0xffd8bf,.48)
  for(let i=0;i<10;i++){
    const cl=O(dawnHorizon,cloudMat,-90+i*20,28+(i%3)*8,-75-(i%2)*25,15+(i%3)*4,4.2,5.5)
    cl.castShadow=false;dawnClouds.push({m:cl,bx:-90+i*20})
  }

  // Sculpted White-and-Gold Arched Window Mullions across the 42m Sunrise Bay Window!
  for(const mx of [-20,-10,0,10,20])FB(vista,creamMat,mx,11.5,-96.6,.48,22,.48).castShadow=false
  for(const my of [7.5,15.0])FB(vista,creamMat,0,my,-96.6,41,.42,.48).castShadow=false

  // Multi-Pleated Crimson-and-Gold Velvet Sunrise Curtains (sweep wide open at 06:00 AM!)
  const curtainMat=new T.MeshStandardMaterial({color:0xa8223d,roughness:.68})
  const curtainL=G(vista,-10.5,11.5,-95.5)
  const curtainR=G(vista, 10.5,11.5,-95.5)
  for(let i=0;i<5;i++){
    B(curtainL,curtainMat,-8.4+i*4.2,0,(i%2)*.22,4.4,22.8,.7,.2)
    B(curtainR,curtainMat,-8.4+i*4.2,0,(i%2)*.22,4.4,22.8,.7,.2)
  }
  // Golden velvet hem & brass curtain rod
  FB(curtainL,brassMat,0,-11.1,.35,21.4,.45,.3)
  FB(curtainR,brassMat,0,-11.1,.35,21.4,.45,.3)
  FD(vista,brassMat,0,23.2,-95.2,.38,46).rotation.z=PI/2

  // 5 Volumetric 3D Golden Sunrise God-Rays pouring diagonally across the room once Curtains Open!
  const godRays=[]
  const godRayMat=new T.MeshBasicMaterial({color:0xffe69c,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false})
  for(let i=0;i<5;i++){
    const ray=new T.Mesh(new T.CylinderGeometry(2.0,5.2,32,12,1,true),godRayMat)
    ray.position.set(-14+i*7,10.0,-82.0)
    ray.rotation.x=-.62
    vista.add(ray);godRays.push(ray)
  }

  // COLOSSAL 5.6m Golden Grandfather Clock floating majestically above the Sunrise Bay Window!
  const clockGroup=G(vista,0,18.2,-94.4)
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
  clockGroup.add(new T.Mesh(new T.CircleGeometry(3.1,36),new T.MeshBasicMaterial({map:clockFaceTex})))
  const clockRim=new T.Mesh(new T.TorusGeometry(3.2,.24,10,36),brassMat)
  clockGroup.add(clockRim)
  const hourHand=G(clockGroup,0,0,.1)
  B(hourHand,0x2e1f2b,0,.78,0,.22,1.65,.08,.02)
  const minHand=G(clockGroup,0,0,.16)
  B(minHand,0xc81f38,0,1.15,0,.15,2.35,.06,.02)

  // ===== GRAND 06:00 AM WELCOME HOME CELEBRATION PROPS (Unfurl During the 5-Act Finale!) =====
  const welcomeGroup=G(vista)
  welcomeGroup.visible=false

  // Giant Hand-Painted "🎉 欢迎回家，布布！ ♥" Welcome Banner hanging above the Family Sofa!
  const bannerTex=paintRect(1024,256,c=>{
    const g=c.createLinearGradient(0,0,1024,0)
    g.addColorStop(0,'#b82442');g.addColorStop(.5,'#e04862');g.addColorStop(1,'#b82442')
    c.fillStyle=g;c.fillRect(0,0,1024,256)
    c.strokeStyle='#ffe28c';c.lineWidth=14;c.strokeRect(14,14,996,228)
    c.fillStyle='#fff9eb';c.font='bold 74px "Microsoft YaHei",sans-serif';c.textAlign='center'
    c.fillText('🎉 欢迎回家，布布！ ♥',512,118)
    c.fillStyle='#ffe89c';c.font='bold 38px sans-serif'
    c.fillText('WELCOME HOME BUBU · 9,000 KM 圆满大团圆 · 06:00 AM',512,196)
  })
  const welcomeBanner=new T.Mesh(new T.PlaneGeometry(22.0,5.5),new T.MeshBasicMaterial({map:bannerTex,side:T.DoubleSide}))
  welcomeBanner.position.set(0,11.6,-89.5)
  welcomeGroup.add(welcomeBanner)

  // Festive Colorful Party Bunting Pennants gracefully framing ABOVE the Welcome Banner!
  const buntCols=[0xff6b8b,0xffd466,0x68d4a2,0x6cc2ff,0xd696ff]
  for(let i=0;i<19;i++){
    const bt=i/18
    const bx=-24+bt*48,by=18.0-sin(bt*PI)*2.4
    const flag=new T.Mesh(new T.ConeGeometry(.72,1.45,3),new T.MeshStandardMaterial({color:buntCols[i%5],emissive:buntCols[i%5],emissiveIntensity:.25}))
    flag.rotation.x=PI;flag.position.set(bx,by,-83.5);welcomeGroup.add(flag)
  }

  // 16 Rising Heart & Star Celebration Balloons flanking left & right (never blocking the Banner text!)
  const balloons=[]
  for(let i=0;i<16;i++){
    const side=(i%2===0)?-1:1
    const lane=Math.floor(i/2)
    const bx=side*(13.2+(lane%4)*2.45)
    const bNode=G(welcomeGroup,bx,1.0+(i%4)*1.5,-84.0-(i%3)*3.5)
    const col=buntCols[i%5]
    O(bNode,new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.22,roughness:.25}),0,0,0,.78,.92,.78)
    FD(bNode,0xfff6e0,0,-1.4,0,.025,2.2)
    balloons.push({node:bNode,baseX:bx,baseY:1.0+(i%4)*1.5,spd:1.4+(i%3)*.45,ph:i*.8})
  }

  // 4 Converging Hero Light-Beams shooting from the 4 Heart Pedestals into the Grandfather Clock during Act 1!
  const finaleBeams=[]
  const beamOrigins=[
    {pos:new T.Vector3(0,5.8,-80.5),col:0x58c2ff},
    {pos:new T.Vector3(11.5,5.1,-78.0),col:0xff5978},
    {pos:new T.Vector3(-11.5,5.1,-78.0),col:0xff9cc2},
    {pos:new T.Vector3(-4.8,.8,-79.0),col:0xffc24d}
  ]
  const clockTarget=new T.Vector3(0,18.2,-94.2)
  for(const bo of beamOrigins){
    const len=bo.pos.distanceTo(clockTarget)
    const mat=new T.MeshBasicMaterial({color:bo.col,transparent:true,opacity:0,depthWrite:false})
    const bm=new T.Mesh(new T.CylinderGeometry(.26,.42,len,10,1,true),mat)
    bm.position.copy(bo.pos).add(clockTarget).multiplyScalar(.5)
    bm.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),clockTarget.clone().sub(bo.pos).normalize())
    vista.add(bm);finaleBeams.push({mesh:bm,mat})
  }

  // Helper to add grapple hooks per zone
  function addZoneHook(parent,zoneHooks,id,x,y,z,kind,label,radius=13.0){
    const node=G(parent,x,y,z)
    O(node,glowMat(0x9cf0ff),0,0,0,.3).castShadow=false
    const ring=new T.Mesh(new T.TorusGeometry(.64,.09,8,24),glowMat(0xfff1a8,.95))
    node.add(ring)
    const hk={id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius}
    zoneHooks.push(hk)
    hooks.push(hk)
    return hk
  }

  // =========================================================================
  // ZONE 1: SOUTH COZY FOYER & 9,000KM MEMORY GALLERY PROMENADE (Z: +35 -> -64)
  // =========================================================================
  const z1Group=G(scene)
  const z1Solids=[],z1Hooks=[]
  const z1Solid=(x,z,w,d,h,low=0,tag='')=>{const b=makeBox(x,z,w,d,h,low,tag);z1Solids.push(b);return b}

  // Warm Glowing Balcony Sliding Door behind the 4 heroes (entering straight from Chapter 5!)
  B(z1Group,woodMat,0,4.8,35.2,11.6,9.6,.6,.14)
  FB(z1Group,glowMat(0x9ec8f2,.48),0,4.6,34.8,10.2,8.4,.2)

  // Carved Wooden Wing Archway Signs (crisp unclipped text!)
  const makeWingSign=(x,z,ry,title,sub,col)=>{
    const tex=paintRect(512,160,c=>{
      c.fillStyle='#33223b';c.fillRect(0,0,512,160)
      c.strokeStyle=col;c.lineWidth=10;c.strokeRect(8,8,496,144)
      c.fillStyle=col;c.font='bold 31px sans-serif';c.textAlign='center'
      c.fillText(title,256,66)
      c.fillStyle='#fff6ea';c.font='bold 22px sans-serif'
      c.fillText(sub,256,118)
    })
    const m=new T.Mesh(new T.PlaneGeometry(7.2,2.25),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}))
    m.position.set(x,6.2,z);m.rotation.y=ry;z1Group.add(m)
  }
  makeWingSign(19.5,18.0,-.28,'🕰️ 东翼 · 黄金发条钟楼','必须按 T 怀表时停过齿轮与瞬闭快门！','#ffd978')
  makeWingSign(-19.5,18.0,.28,'🙃 西翼 · 倒转星光客厅','踩紫垫倒走天花板 + T 冻住摆动吊灯！','#e6b5ff')

  // Warm Framed Journey Memory Easels along the Central Carpet!
  const journeyFrames=[
    [-8.2, 10.0, PI/2, 'sydney-radio'],
    [ 8.2,-10.0,-PI/2,'harbour-sail'],
    [-8.2,-30.0, PI/2,'airport-reunion'],
    [ 8.2,-48.0,-PI/2,'balcony-rainbow']
  ]
  for(const [fx,fz,fry,key] of journeyFrames){
    B(z1Group,woodMat,fx,1.45,fz,2.0,2.9,2.0,.12)
    z1Solid(fx,fz,2.0,2.0,2.9,0,'galleryPillar')
    const mp=makePolaroid3D(z1Group,fx,4.35,fz,makePostcardTexture(key),fry)
    mp.scale.setScalar(1.4)
  }

  // =========================================================================
  // ZONE 2 (EAST WING): ORNATE BRASS CLOCKWORK TOWER — REQUIRED TIME-FREEZE (T) PUZZLES!
  // =========================================================================
  const z2Group=G(scene)
  const z2Solids=[],z2Hooks=[]
  const z2Solid=(x,z,w,d,h,low=0,tag='')=>{const b=makeBox(x,z,w,d,h,low,tag);z2Solids.push(b);return b}

  // Decorative Giant Kinetic Brass Wall Cogs turning along the East Wall (freeze cleanly with T!)
  const wallCogs=[
    makeWallCog(z2Group,36.2,11.5,-6.0,4.6,0xd69f42),
    makeWallCog(z2Group,36.2,13.5,-22.0,5.2,0xb87c34),
    makeWallCog(z2Group,36.2,11.0,-39.0,4.4,0xe0ab4d)
  ]

  // Carved Honey-Mahogany Clockwork Entry Steps (y = 0 -> 1.12 -> 2.16)
  B(z2Group,woodMat,16.5,.55,14.5,5.6,1.1,4.6,.14)
  z2Solid(16.5,14.5,5.6,4.6,1.12,0,'eastStep')
  B(z2Group,woodMat,18.5,1.08,10.5,6.0,2.15,5.4,.16)
  FB(z2Group,brassMat,18.5,2.16,10.5,5.4,.1,4.8)
  z2Solid(18.5,10.5,6.0,5.4,2.2,0,'eastStep')

  // Brisk Brass Clockwork Elevator #1 (24.5, y: 2.2 <-> 8.0, z = 5.8) — FREEZE WITH T AT TOP!
  const elevator1=G(z2Group,24.5,2.4,5.8)
  B(elevator1,brassMat,0,0,0,5.0,.58,5.0,.12)
  FB(elevator1,0xfff2c8,0,.32,0,4.3,.08,4.3)
  const elev1Box=z2Solid(24.5,5.8,5.0,5.0,2.7,2.1,'elevator1')

  // East Clockwork Terrace #1 (24.5, y = 7.9, z: +2.0 -> -5.8)
  B(z2Group,woodMat,24.5,3.95,-1.9,9.2,7.9,7.8,.2)
  FB(z2Group,0xffe4a3,24.5,7.98,-1.9,8.4,.16,7.0)
  z2Solid(24.5,-1.9,9.2,7.8,8.06,0,'eastDeck1')

  // 3 HIGH-SPEED WIDE-SWINGING BRASS GEARS (amp ±5.2m, speed 2.35x -> T TIME-FREEZE SHINES!)
  const gear1=makeGearPlatform(z2Group,24.5,7.7,-10.8,3.1,0xe0a642)
  const gear1Box=z2Solid(24.5,-10.8,6.2,6.2,8.02,7.3,'gear1')
  const gear2=makeGearPlatform(z2Group,24.5,7.7,-19.8,3.1,0x58c4d4)
  const gear2Box=z2Solid(24.5,-19.8,6.2,6.2,8.02,7.3,'gear2')
  const gear3=makeGearPlatform(z2Group,24.5,7.7,-28.8,3.1,0xf08c62)
  const gear3Box=z2Solid(24.5,-28.8,6.2,6.2,8.02,7.3,'gear3')

  // Twin Fast Brass Pendulums sweeping between Gears (freeze mid-air with T!)
  const pendulums=[
    makePendulum(z2Group,24.5,18.0,-15.3,9.6),
    makePendulum(z2Group,24.5,18.0,-24.3,9.6)
  ]

  // East Mid-Terrace (24.5, y = 8.2, z: -33.2 -> -40.8)
  B(z2Group,woodMat,24.5,4.1,-37.0,9.4,8.2,7.6,.2)
  FB(z2Group,0xa6ebf5,24.5,8.26,-37.0,8.6,.16,6.8)
  z2Solid(24.5,-37.0,9.4,7.6,8.36,0,'eastMidDeck')

  // Golden Morning Updraft lifting Bubu cleanly onto East Music-Box Gallery!
  function addUpdraft(parent,x,z,minY,maxY,r,col=0xffe694){
    const ribbons=[]
    for(let i=0;i<5;i++){
      const m=new T.Mesh(new T.TorusGeometry(r*.72+i*.22,.08,6,24),glowMat(col,.58))
      m.rotation.x=PI/2;m.position.set(x,minY+i*1.8,z)
      parent.add(m);ribbons.push(m)
    }
    updrafts.push({x,z,minY,maxY,r,ribbons})
  }
  addUpdraft(z2Group,24.5,-44.5,6.5,15.8,4.3,0xffe694)

  // East Music-Box Gallery (24.5, y = 11.2, z: -48.5 -> -63.5) WITH REQUIRED TIME-SHUTTER VAULT!
  B(z2Group,woodMat,24.5,5.6,-56.0,12.4,11.2,15.0,.24)
  FB(z2Group,0xffe29c,24.5,11.26,-56.0,11.8,.18,14.2)
  z2Solid(24.5,-56.0,12.4,15.0,11.38,0,'eastGallery')

  // REQUIRED TIME-FREEZE PUZZLE: Fast-Closing Golden Clockwork Vault Shutter!
  // Floor Button at (24.5, 11.38, -51.0) opens Shutter at z = -56.6 for only 1.55s -> STEP ON IT & HIT T TO FREEZE IT OPEN!
  const shutterBtnBase=FD(z2Group,0x7a4c2e,24.5,11.46,-51.0,1.5,.18)
  const shutterBtnTopMat=new T.MeshStandardMaterial({color:0xffbe42,emissive:0xc96814,emissiveIntensity:.55,roughness:.3})
  const shutterBtnTop=FD(z2Group,shutterBtnTopMat,24.5,11.64,-51.0,1.2,.2)
  const shutterBtnRing=new T.Mesh(new T.TorusGeometry(1.45,.08,8,28),glowMat(0xffe184,.9))
  shutterBtnRing.rotation.x=PI/2;shutterBtnRing.position.set(24.5,11.72,-51.0);z2Group.add(shutterBtnRing)

  const shutterSignTex=paintRect(384,128,c=>{
    c.fillStyle='#3b2416';c.fillRect(0,0,384,128)
    c.strokeStyle='#ffd66b';c.lineWidth=8;c.strokeRect(6,6,372,116)
    c.fillStyle='#ffe28c';c.font='bold 30px sans-serif';c.textAlign='center'
    c.fillText('⏱️ 瞬闭时钟快门！',192,50)
    c.fillStyle='#fff6dc';c.font='bold 22px sans-serif'
    c.fillText('踩按钮立刻按 T 怀表时停穿过！',192,96)
  })
  const shutterSign=new T.Mesh(new T.PlaneGeometry(4.4,1.45),new T.MeshBasicMaterial({map:shutterSignTex,side:T.DoubleSide}))
  shutterSign.position.set(20.6,13.6,-53.5);shutterSign.rotation.y=.52;z2Group.add(shutterSign)

  // Ornate Brass Clockwork Vault Arch + Fast-Closing Door Leaves at z = -56.6!
  for(const sx of [18.8,30.2]){
    FB(z2Group,woodMat,sx,14.2,-56.6,1.2,5.8,1.2)
    z2Solid(sx,-56.6,1.4,1.4,17.2,11.2,'vaultPillar')
  }
  FB(z2Group,brassMat,24.5,17.2,-56.6,12.8,.8,1.4)
  const shutterLeafL=B(z2Group,brassMat,21.8,14.1,-56.6,5.0,5.6,.55,.08)
  const shutterLeafR=B(z2Group,brassMat,27.2,14.1,-56.6,5.0,5.6,.55,.08)
  const shutterBlocker=z2Solid(24.5,-56.6,10.8,1.0,17.0,11.2,'shutterGate')

  // Giant Brass Music-Box Drum & Golden Dawn Key #1 inside the Vault!
  const musicDrum=FD(z2Group,brassMat,24.5,13.4,-62.4,1.35,6.2)
  musicDrum.rotation.z=PI/2
  const dawnKey1=G(z2Group,24.5,12.8,-59.8)
  O(dawnKey1,glowMat(0xffe070,.96),0,0,0,.7)
  const k1Ring=new T.Mesh(new T.TorusGeometry(1.2,.13,8,24),glowMat(0x7af5ff,.92))
  dawnKey1.add(k1Ring)

  // =========================================================================
  // ZONE 3 (WEST WING): DREAMY STARLIGHT UPSIDE-DOWN COZY PARLOR (CEIL_Y = 13.0!)
  // =========================================================================
  const z3Group=G(scene)
  const z3Solids=[],z3Hooks=[]

  // Glowing Lavender-Gold Gravity Inversion Pad on Floor (-20.0, 0, +13.0) + Rising Gravity Ribbons!
  FD(z3Group,0x593d7d,-20.0,.14,13.0,2.4,.26)
  const gravPadFloor=FD(z3Group,0xc78cff,-20.0,.36,13.0,1.95,.22)
  const gravFloorRing=new T.Mesh(new T.TorusGeometry(2.2,.11,8,28),glowMat(0xe5c2ff,.95))
  gravFloorRing.rotation.x=PI/2;gravFloorRing.position.set(-20.0,.54,13.0);z3Group.add(gravFloorRing)
  const gravRibbons=[]
  for(let i=0;i<6;i++){
    const gr=new T.Mesh(new T.TorusGeometry(1.5+i*.15,.06,6,24),glowMat(0xdca8ff,.45))
    gr.rotation.x=PI/2;gr.position.set(-20.0,1.2+i*2.0,13.0);z3Group.add(gr);gravRibbons.push(gr)
  }

  const gravSignTex=paintRect(320,144,c=>{
    c.fillStyle='#321d4d';c.fillRect(0,0,320,144)
    c.strokeStyle='#e0a8ff';c.lineWidth=8;c.strokeRect(6,6,308,132)
    c.fillStyle='#f0d4ff';c.font='bold 34px sans-serif';c.textAlign='center'
    c.fillText('🙃 倒转重力垫',160,56)
    c.fillStyle='#fff6ff';c.font='bold 22px sans-serif'
    c.fillText('按 E 翻转走上倒转童话客厅！',160,104)
  })
  const gravSign=new T.Mesh(new T.PlaneGeometry(3.6,1.6),new T.MeshBasicMaterial({map:gravSignTex}))
  gravSign.position.set(-20.0,2.5,9.6);z3Group.add(gravSign)

  // 3 Cozy Upside-Down Ceiling Rooms (walkable underside at CEIL_Y = 13.0, x ∈ [-30.0, -17.0]!)
  const ceilMat=new T.MeshStandardMaterial({color:0xf2e2cb,roughness:.72})
  // Room A: Upside-Down Cozy Tea Parlor (z: +15.0 -> -9.0)
  B(z3Group,ceilMat,-23.5,13.3,3.0,13.0,.6,24.0,.14)
  FB(z3Group,0xff9eb5,-23.5,12.96,4.0,7.6,.08,7.6).castShadow=false
  B(z3Group,0x9e6a46,-23.5,12.2,-.5,3.8,1.3,2.4,.12)
  B(z3Group,0x4d6b9e,-28.0,12.0,7.5,2.4,1.8,6.8,.18)

  // Chandelier Gap #1 (z: -9.0 -> -16.0)
  makeChandelier(z3Group,-23.5,11.0,-12.5)
  addZoneHook(z3Group,z3Hooks,'ceil-hook-1',-23.5,11.0,-12.5,'ceilSwing','萌萌倒转白帽绳荡过水晶吊灯 #1！',14.5)

  // Room B: Upside-Down Cozy Study (z: -16.0 -> -36.0)
  B(z3Group,ceilMat,-23.5,13.3,-26.0,13.0,.6,20.0,.14)
  FB(z3Group,0xffe4a3,-23.5,12.96,-26.0,6.6,.08,12.0).castShadow=false
  B(z3Group,0x8a5738,-23.5,12.15,-26.0,4.2,1.5,7.2,.14)
  B(z3Group,0x6e422b,-28.8,11.2,-26.0,1.8,3.6,11.0,.12)

  // SWINGING Chandelier Gap #2 (z: -36.0 -> -43.0) — SWINGS SIDE-TO-SIDE UNTIL FROZEN WITH T!
  const swingChandelier=makeChandelier(z3Group,-23.5,11.0,-39.5)
  const ceilHook2=addZoneHook(z3Group,z3Hooks,'ceil-hook-2',-23.5,11.0,-39.5,'ceilSwing','按 T 冻住摆动水晶吊灯再按 F 荡过去！',15.0)

  // Room C: Upside-Down Starlight Balcony (z: -43.0 -> -64.0)
  B(z3Group,ceilMat,-23.5,13.3,-53.5,13.0,.6,21.0,.14)
  FB(z3Group,0x8ae8ff,-23.5,12.96,-53.5,7.2,.08,15.0).castShadow=false
  const dawnKey2=G(z3Group,-23.5,11.4,-59.5)
  O(dawnKey2,glowMat(0xdc9eff,.96),0,0,0,.7)
  const k2Ring=new T.Mesh(new T.TorusGeometry(1.2,.13,8,24),glowMat(0xffe194,.92))
  dawnKey2.add(k2Ring)

  const gravPadCeilS=FD(z3Group,0x78f0ff,-23.5,12.88,12.0,1.9,.22)
  const gravPadCeilN=FD(z3Group,0x78f0ff,-23.5,12.88,-53.0,1.9,.22)

  // =========================================================================
  // ZONE 4 (NORTH CONSERVATORY): 4-HERO ENSEMBLE STAGE & BEIJING SUNRISE SANCTUARY!
  // =========================================================================
  const z4Group=G(scene)
  const z4Solids=[],z4Hooks=[]
  const z4Solid=(x,z,w,d,h,low=0,tag='')=>{const b=makeBox(x,z,w,d,h,low,tag);z4Solids.push(b);return b}

  // Shimmering Golden Dream Veil gating North Conservatory at z = -66.0!
  const stageBarrierMat=new T.MeshStandardMaterial({color:0xffe49c,transparent:true,opacity:.24,roughness:.1})
  const stageBarrier=FB(z4Group,stageBarrierMat,0,5.5,-66.0,72.0,11.0,.55)
  stageBarrier.castShadow=false
  const stageBlocker=z4Solid(0,-66.0,74.0,1.2,11.2,0,'stageBarrier')

  // Retractable Elevated Ensemble Stage Towers (glide flush into floor at 06:00 AM Act 2 for an unobstructed living room!)
  const stageTowers=G(z4Group)
  // 1) Bunny's High Rose-Gold Pedestal (-11.5, y = 4.6, z = -78.0) -> Bunny Super Double-Jump!
  B(stageTowers,0xb56684,-11.5,2.3,-78.0,5.4,4.6,5.4,.18)
  FB(stageTowers,0xffe4ec,-11.5,4.62,-78.0,4.8,.12,4.8)
  const bunnyStageBox=z4Solid(-11.5,-78.0,5.4,5.4,4.66,0,'bunnyStage')
  // 2) Bubu's High Crimson-Gold Pedestal (+11.5, y = 4.6, z = -78.0) -> Bubu Glide via Central Updraft!
  B(stageTowers,0xb8495c,11.5,2.3,-78.0,5.4,4.6,5.4,.18)
  FB(stageTowers,0xffe4c2,11.5,4.62,-78.0,4.8,.12,4.8)
  const bubuStageBox=z4Solid(11.5,-78.0,5.4,5.4,4.66,0,'bubuStage')
  addUpdraft(stageTowers,6.0,-74.0,.5,9.0,3.4,0xffb8c6)

  // 3) Mengmeng's High Sky-Blue Balcony Deck (0, y = 5.2, z = -80.5) -> Mengmeng White Hoodie Strings (F)!
  B(stageTowers,0x4978b8,0,4.98,-80.5,5.8,.48,4.6,.14)
  FB(stageTowers,0xdcf4ff,0,5.24,-80.5,5.2,.1,4.0)
  const mengStageBox=z4Solid(0,-80.5,5.8,4.6,5.26,4.7,'mengStage')

  // 4) SCULPTED ANTIQUE BRASS GRANDFATHER-CLOCK WEIGHT (-3.8, 0, -70.5) — REQUIRED FOR BEAR BROTHER!!
  const clockWeight=G(z4Group,-3.8,0,-70.5)
  FD(clockWeight,brassMat,0,.82,0,.88,1.55)
  FD(clockWeight,0xfff3c8,0,.82,0,.95,.22)
  FD(clockWeight,0x9e6324,0,.12,0,.96,.22)
  FD(clockWeight,0x9e6324,0,1.52,0,.96,.22)
  const wHandle=new T.Mesh(new T.TorusGeometry(.42,.09,8,20),brassMat)
  wHandle.position.set(0,1.88,0);clockWeight.add(wHandle)
  const weightBeacon=new T.Mesh(new T.TorusGeometry(1.25,.08,8,28),glowMat(0xffd466,.85))
  weightBeacon.rotation.x=PI/2;weightBeacon.position.y=.12;clockWeight.add(weightBeacon)

  // The 4 Family Heart Pedestals (0..2 on retractable towers; Index 3 = Bear Brother's Hydraulic Counterweight Scale!)
  const pedestals=[
    makeHeartPedestal(stageTowers,0,5.26,-80.5,0x58c2ff,'萌萌 · 蓝心台'),
    makeHeartPedestal(stageTowers,11.5,4.66,-78.0,0xff5978,'布布 · 红心台'),
    makeHeartPedestal(stageTowers,-11.5,4.66,-78.0,0xff9cc2,'跳跳 · 粉心台'),
    makeHeartPedestal(z4Group,-4.8,0,-79.0,0xffc24d,'熊哥哥 · 重压金心台',true)
  ]

  // COZY SUNLIT BEIJING FAMILY SOFA SANCTUARY (z: -85 -> -95) + HOT COCOA & WELCOME CAKE TABLE!
  B(z4Group,0xb88456,0,.26,-89.5,24.0,.52,11.0,.16)
  z4Solid(0,-89.5,24.0,11.0,.54,0,'sunriseDais')
  const sofa=G(z4Group,0,.54,-90.8)
  const sofaMat=new T.MeshStandardMaterial({color:0x364d75,roughness:.85})
  const cushionMat=new T.MeshStandardMaterial({color:0x4a6696,roughness:.88})
  B(sofa,sofaMat,0,.65,0,8.4,1.3,3.2,.24)
  B(sofa,cushionMat,0,1.42,.15,7.6,.45,2.5,.18)
  B(sofa,sofaMat,0,2.25,-1.3,8.4,2.3,.68,.22)
  for(const s of [-1,1])B(sofa,sofaMat,s*4.05,1.45,0,.75,1.95,3.2,.18)
  O(sofa,0xffc96b,-2.6,1.98,-.55,.68,.58,.36)
  O(sofa,0xff829c, 2.6,1.98,-.55,.68,.58,.36)
  // Cozy warm plaid throw blanket draped over sofa corner
  B(sofa,0xd94c5c,3.6,1.9,.4,.9,1.1,1.6,.12)
  z4Solid(0,-90.8,8.4,3.2,2.26,.54,'familySofa')

  // Cozy Wooden Welcome Coffee Table in front of the Sofa with a Welcome Cake + 4 Hot Cocoa Mugs!
  const teaTable=G(z4Group,0,.54,-85.8)
  B(teaTable,woodMat,0,.75,0,4.8,.22,2.2,.08)
  for(const tx of [-2.0,2.0])for(const tz of [-.8,.8])FD(teaTable,woodMat,tx,.38,tz,.12,.75)
  // Two-tier strawberry cream "Welcome Home" Cake with glowing golden candles!
  FD(teaTable,0xfff6e5,0,1.1,0,.78,.48)
  FD(teaTable,0xff9cb4,0,1.45,0,.52,.36)
  for(const cx of [-.18,0,.18]){
    FD(teaTable,0xffe484,cx,1.76,0,.04,.28)
    O(teaTable,glowMat(0xffc954),cx,1.95,0,.07).castShadow=false
  }
  for(const [mx,mz,mc] of [[-1.6,.2,0x66c2ff],[-1.2,-.4,0xff6e8c],[1.4,.2,0xffb8d0],[1.8,-.3,0xffcb66]]){
    FD(teaTable,mc,mx,1.02,mz,.22,.34)
  }
  z4Solid(0,-85.8,4.8,2.2,1.5,.54,'teaTable')

  // North Stage Grapple Hooks!
  const mengStageHook=addZoneHook(z4Group,z4Hooks,'meng-stage-hook',0,7.0,-77.5,'stageSwing','萌萌白帽绳荡上中央蓝心台',15.5)
  mengStageHook.active=false
  const sunriseHook=addZoneHook(z4Group,z4Hooks,'sunrise-cord',0,8.8,-92.5,'finale','拉开清晨六点金色丝绒大窗帘 · 迎接布布大团圆！！',34.0)
  sunriseHook.active=false

  // ===== 6 HIDDEN RED-RIBBON BUTTONS =====
  const btnSpecs=[
    {id:0,x:18.5, y:3.1, z:10.5, label:'东翼发条钟楼台阶上的红丝带纽扣'},
    {id:1,x:24.5, y:12.6,z:-44.5,label:'东翼金光上升气流高空的纽扣（布布滑翔！）'},
    {id:2,x:-23.5,y:11.9,z:4.0,  label:'西翼倒转客厅粉地毯上的红丝带纽扣（倒走天花板！）'},
    {id:3,x:-23.5,y:11.6,z:-12.5,label:'西翼水晶吊灯 #1 正下方的倒转纽扣'},
    {id:4,x:6.0,  y:7.5, z:-74.0,label:'北殿大舞台上升气流里的红丝带纽扣'},
    {id:5,x:0,    y:3.2, z:-90.8,label:'北京家日出落地窗前温暖沙发上的红丝带纽扣'}
  ]
  for(const sp of btnSpecs){
    const mesh=makeButtonToken(scene,sp.x,sp.y,sp.z)
    buttons.push({...sp,baseY:sp.y,mesh,collected:false})
  }

  // ===== 2 CHERISHED POLAROIDS =====
  const eastPhoto=makePolaroid3D(z2Group,28.5,12.3,-61.5,bubuSydneyUrl,-.45)
  const westPhoto=makePolaroid3D(z3Group,-27.5,11.7,-61.0,makePostcardTexture('dawn-clock'),.45)

  // ===== REGISTER 4 ZONES =====
  stream.register({
    id:'foyer',label:'南厅 · 凌晨五点温馨家宅与记忆长廊',
    zMin:-66,zMax:38,group:z1Group,solids:z1Solids,hooks:z1Hooks,alwaysVisible:true
  })
  stream.register({
    id:'eastClock',label:'东翼 · 黄金发条钟楼与瞬闭快门',
    zMin:-66,zMax:20,group:z2Group,solids:z2Solids,hooks:z2Hooks,alwaysVisible:true
  })
  stream.register({
    id:'westGravity',label:'西翼 · 倒转星光童话客厅',
    zMin:-66,zMax:20,group:z3Group,solids:z3Solids,hooks:z3Hooks,alwaysVisible:true
  })
  stream.register({
    id:'northStage',label:'北殿 · 06:00 北京日出大舞台与团圆沙发',
    zMin:-100,zMax:-62,group:z4Group,solids:z4Solids,hooks:z4Hooks,alwaysVisible:true
  })

  // ===== WORLD-ANCHORED GOLDEN SUNRISE DUST MOTES (ZERO Jump Jitter + Freeze on T!) =====
  const wrapCoord=(v,center,span)=>v-Math.round((v-center)/span)*span
  const motes=[]
  const moteGeo=new T.SphereGeometry(.095,6,6)
  const moteMat=glowMat(0xffe69c,.82)
  for(let i=0;i<90;i++){
    const m=new T.Mesh(moteGeo,moteMat)
    scene.add(m)
    motes.push({
      m,
      wx:(Math.random()-.5)*66,
      wy:1.2+Math.random()*20.0,
      wz:(Math.random()-.5)*66,
      ph:Math.random()*PI*2
    })
  }

  // 3D Golden Time-Freeze Ripple Shockwave Ring!
  const freezeWaveMat=new T.MeshBasicMaterial({color:0xffdf78,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false})
  const freezeWave=new T.Mesh(new T.RingGeometry(.6,1.1,36),freezeWaveMat)
  freezeWave.rotation.x=-PI/2;scene.add(freezeWave)
  let freezeWaveProg=1

  let simTime=0
  let curtainProg=0
  let barrierProg=0
  let shutterOpenAmt=0
  let prevG1=24.5,prevG2=24.5,prevG3=24.5
  const gearDeltas={gear1:0,gear2:0,gear3:0}

  return {
    scene,stream,shadowFollower,
    solids:allSolids,hooks,buttons,updrafts,
    elevator1,elev1Box,gear1,gear1Box,gear2,gear2Box,gear3,gear3Box,
    dawnKey1,dawnKey2,gravPadFloor,gravPadCeilS,gravPadCeilN,
    stageBarrier,stageBlocker,clockWeight,weightBeacon,pedestals,
    eastPhoto,westPhoto,pendulums,gearDeltas,
    welcomeGroup,welcomeBanner,finaleBeams,
    triggerFreezeWave(origin){
      freezeWave.position.set(origin.x,origin.y+.3,origin.z)
      freezeWaveProg=0
    },
    resetFinaleVisuals(){
      curtainProg=0
      curtainL.position.x=-10.5;curtainL.scale.x=1
      curtainR.position.x= 10.5;curtainR.scale.x=1
      godRayMat.opacity=0
      welcomeGroup.visible=false
      welcomeBanner.position.y=24.0
      stageTowers.position.y=0
      stageTowers.visible=true
    },
    update(t,dt,st,focusPos){
      const focus=focusPos||new T.Vector3(0,1,24)
      stream.updateFocus(focus,t,dt,st,{wideView:true})
      shadowFollower.update(focus,dt)

      // Clockwork advances ONLY when NOT Time-Frozen!
      if(!st.timeFrozen){
        simTime+=dt
      }

      // Expanding 3D Golden Shockwave Ring when pressing T!
      if(freezeWaveProg<1){
        freezeWaveProg=min(1,freezeWaveProg+dt*2.4)
        freezeWave.scale.setScalar(1+freezeWaveProg*28)
        freezeWaveMat.opacity=(1-freezeWaveProg)*.85
      }else{
        freezeWaveMat.opacity=0
      }

      // Decorative Wall Cogs freeze dramatically when Time-Frozen!
      wallCogs.forEach((c,i)=>{c.rotation.x=simTime*(i%2?-.45:.38)})

      // Brisk Brass Elevator #1 (freezes cleanly when T active!)
      const ey=5.1+sin(simTime*2.15)*2.95
      elevator1.position.y=ey
      elev1Box.min.y=ey-.3;elev1Box.max.y=ey+.34

      // 3 High-Speed Wide-Swinging Brass Gears (freeze rock-solid & glow gold when T active!)
      const gx1=24.5+sin(simTime*2.35)*5.0
      const gx2=24.5-sin(simTime*2.35)*5.0
      const gx3=24.5+cos(simTime*2.2)*5.0
      gearDeltas.gear1=gx1-prevG1;prevG1=gx1
      gearDeltas.gear2=gx2-prevG2;prevG2=gx2
      gearDeltas.gear3=gx3-prevG3;prevG3=gx3

      const gearEm=st.timeFrozen?.75:.12
      ;[gear1,gear2,gear3].forEach(g=>{g.mat.emissiveIntensity=T.MathUtils.damp(g.mat.emissiveIntensity,gearEm,8,dt)})
      gear1.root.position.x=gx1;gear1.root.rotation.y=simTime*2.4
      gear1Box.min.x=gx1-3.1;gear1Box.max.x=gx1+3.1
      gear2.root.position.x=gx2;gear2.root.rotation.y=-simTime*2.4
      gear2Box.min.x=gx2-3.1;gear2Box.max.x=gx2+3.1
      gear3.root.position.x=gx3;gear3.root.rotation.y=simTime*2.3
      gear3Box.min.x=gx3-3.1;gear3Box.max.x=gx3+3.1

      // Twin Fast Brass Pendulums (freeze mid-air with golden glow!)
      pendulums.forEach((pd,i)=>{
        const pAng=sin(simTime*2.4+i*1.8)*.62
        pd.pivot.rotation.z=pAng
        pd.bobMat.emissiveIntensity=st.timeFrozen?.85:.2
        pd.wx=pd.x+sin(pAng)*pd.len
        pd.wy=pd.pivotY-cos(pAng)*pd.len
      })

      // REQUIRED TIME-FREEZE PUZZLE: Fast-Closing Clockwork Shutter Door on East Music-Box Gallery!
      const shutterTarget=(st.dawnKey1||st.shutterTimer>0)?1:0
      const shutterRate=(shutterTarget>shutterOpenAmt)?11.0:(st.timeFrozen?0:8.5)
      shutterOpenAmt=T.MathUtils.damp(shutterOpenAmt,shutterTarget,shutterRate,dt)
      shutterLeafL.position.x=21.8-shutterOpenAmt*3.8
      shutterLeafR.position.x=27.2+shutterOpenAmt*3.8
      if(shutterOpenAmt>.55){
        shutterBlocker.min.set(999,999,999);shutterBlocker.max.set(999,999,999)
      }else{
        shutterBlocker.min.set(24.5-5.4,11.2,-56.6-.5)
        shutterBlocker.max.set(24.5+5.4,17.0,-56.6+.5)
      }
      shutterBtnTop.position.y=st.shutterTimer>0?11.52:11.64
      shutterBtnTopMat.emissiveIntensity=st.shutterTimer>0?1.35:.45

      // West Wing Swinging Crystal Chandelier #2 (freezes cleanly with T!)
      const ch2X=-23.5+sin(simTime*2.15)*4.6
      swingChandelier.position.x=ch2X
      ceilHook2.pos.x=ch2X
      ceilHook2.node.position.x=ch2X

      // Gravity Pad rising ribbons
      gravRibbons.forEach((gr,i)=>{
        const frac=((t*.42+i/gravRibbons.length)%1)
        gr.position.y=.6+frac*12.2
        gr.material.opacity=sin(frac*PI)*.52
      })

      musicDrum.rotation.x=simTime*.8

      // Grandfather Clock Hands reflect real Story Progress: 5:00 -> 5:25 -> 5:45 -> 5:58 -> 6:00 AM!
      const mins=st.completed?60:(st.keysFound===0?0:st.keysFound===1?25:st.allPedestalsLit?58:45)
      minHand.rotation.z=T.MathUtils.damp(minHand.rotation.z,-(mins/60)*PI*2,4,dt)
      hourHand.rotation.z=T.MathUtils.damp(hourHand.rotation.z,-((5+mins/60)/12)*PI*2,4,dt)

      // North Stage Barrier dissolves smoothly once BOTH Dawn Keys unlocked!
      const stageUnlocked=(st.dawnKey1&&st.dawnKey2)
      if(stageUnlocked&&barrierProg<1){
        barrierProg=min(1,barrierProg+dt*1.5)
        stageBarrier.position.y=5.5+barrierProg*16
        stageBarrierMat.opacity=.26*(1-barrierProg)
        if(barrierProg>.5){
          stageBlocker.min.set(999,999,999);stageBlocker.max.set(999,999,999)
        }
      }
      stageBarrier.visible=barrierProg<1

      // Dawn Keys & Clock Weight Beacon
      dawnKey1.visible=!st.dawnKey1
      dawnKey2.visible=!st.dawnKey2
      if(dawnKey1.visible){dawnKey1.rotation.y=t*2;k1Ring.rotation.x=t*2.4}
      if(dawnKey2.visible){dawnKey2.rotation.y=-t*2;k2Ring.rotation.x=t*2.4}
      weightBeacon.visible=stageUnlocked&&!pedestals[3].lit
      if(weightBeacon.visible){
        weightBeacon.scale.setScalar(1+.12*sin(t*4.5))
      }

      gravFloorRing.rotation.z=t*2
      gravFloorRing.scale.setScalar(1+.06*sin(t*4))

      // Pedestal glowing beacons + Bear Brother's Hydraulic Scale plate sink!
      for(const ped of pedestals){
        ped.topMat.emissiveIntensity=ped.lit?1.38+.2*sin(t*5):.28
        ped.beam.material.opacity=T.MathUtils.damp(ped.beam.material.opacity,ped.lit?.38:0,6,dt)
        if(ped.isScale){
          const targetPadY=ped.lit?.18:(st.broHalfScale?.36:.52)
          ped.pad.position.y=T.MathUtils.damp(ped.pad.position.y,targetPadY,8,dt)
        }
      }

      mengStageHook.active=(stageUnlocked&&!st.allPedestalsLit&&!st.completed)
      sunriseHook.active=(st.allPedestalsLit&&!st.completed)
      if(sunriseHook.active)sunriseHook.ring.scale.setScalar(1.5+.2*sin(t*5))

      for(const u of updrafts){
        u.ribbons.forEach((r,i)=>{
          const frac=((t*.55+i/u.ribbons.length)%1)
          r.position.y=u.minY+frac*(u.maxY-u.minY)
          r.scale.setScalar(.75+sin(frac*PI)*.42)
          r.material.opacity=sin(frac*PI)*.58
        })
      }

      // ===== 06:00 AM GRAND CURTAIN SWEEP, GOD-RAYS, STAGE TRANSFORMATION & WELCOME BANNER! =====
      const openCurtains=st.finaleStage>0?(st.finaleStage>=1):st.completed
      if(openCurtains&&curtainProg<1){
        curtainProg=min(1,curtainProg+dt*.68)
        curtainL.position.x=-10.5-curtainProg*15.5
        curtainL.scale.x=1-curtainProg*.58
        curtainR.position.x= 10.5+curtainProg*15.5
        curtainR.scale.x=1-curtainProg*.58
      }
      // Volumetric Golden Sunrise God-Rays flood the sunlit room!
      godRayMat.opacity=T.MathUtils.damp(godRayMat.opacity,openCurtains?.13:0,2.4,dt)
      godRays.forEach((r,i)=>{r.rotation.z=sin(t*.4+i)*.03})

      // 4 Converging Hero Light-Beams during Act 1 of Finale!
      const beamAlpha=st.finaleStage===1?.68:0
      for(const fb of finaleBeams)fb.mat.opacity=T.MathUtils.damp(fb.mat.opacity,beamAlpha,5,dt)

      // Smoothly retract the 3 puzzle pedestal towers below the floor at Act 2 -> Wide-open cozy Beijing Living Room!
      const hideTowers=(st.finaleStage>=2)||(st.completed&&st.finaleStage===0)
      stageTowers.position.y=T.MathUtils.damp(stageTowers.position.y,hideTowers?-7.8:0,4.5,dt)
      stageTowers.visible=stageTowers.position.y>-7.4
      if(hideTowers&&stageTowers.position.y<-1.5){
        bunnyStageBox.min.set(999,999,999);bunnyStageBox.max.set(999,999,999)
        bubuStageBox.min.set(999,999,999);bubuStageBox.max.set(999,999,999)
        mengStageBox.min.set(999,999,999);mengStageBox.max.set(999,999,999)
      }else if(!hideTowers){
        bunnyStageBox.min.set(-14.2,0,-80.7);bunnyStageBox.max.set(-8.8,4.66,-75.3)
        bubuStageBox.min.set(8.8,0,-80.7);bubuStageBox.max.set(14.2,4.66,-75.3)
        mengStageBox.min.set(-2.9,4.7,-82.8);mengStageBox.max.set(2.9,5.26,-78.2)
      }

      // Welcome Banner & Rising Balloons once Act 2 begins or after completion!
      const showWelcome=st.finaleStage>0?(st.finaleStage>=2):st.completed
      welcomeGroup.visible=showWelcome
      if(showWelcome){
        welcomeBanner.position.y=T.MathUtils.damp(welcomeBanner.position.y,11.6,4.0,dt)
        welcomeBanner.rotation.z=sin(t*1.2)*.014
        for(const b of balloons){
          b.node.position.y=b.baseY+((t*b.spd+b.ph)%17.5)
          b.node.position.x=b.baseX+sin(t*1.5+b.ph)*.65
        }
      }

      sunDisc.position.y=T.MathUtils.damp(sunDisc.position.y,openCurtains?30:15,1.2,dt)
      sunHalo.position.y=sunDisc.position.y
      dawnClouds.forEach((cl,i)=>{cl.m.position.x=cl.bx+sin(t*.12+i)*8})

      // Dynamic Sky & Lighting (Warm Pre-Dawn <-> Golden Time-Freeze <-> Radiant 6:00 AM Sunrise!)
      const targetBg=openCurtains?skySunrise:(st.timeFrozen?skyFreeze:skyPreDawn)
      scene.background.lerp(targetBg,min(1,dt*2.8))
      scene.fog.color.copy(scene.background)
      hemi.intensity=T.MathUtils.damp(hemi.intensity,openCurtains?2.25:st.timeFrozen?1.2:1.55,3,dt)
      sun.intensity=T.MathUtils.damp(sun.intensity,openCurtains?2.55:1.55,3,dt)
      sunriseLight.intensity=T.MathUtils.damp(sunriseLight.intensity,openCurtains?300:85,2.2,dt)

      // World-anchored golden dust motes (freeze cleanly during Time-Freeze, ZERO jump jitter!)
      const mcx=focus.x,mcz=focus.z
      for(const mt of motes){
        const wx=wrapCoord(mt.wx+sin(simTime*.45+mt.ph)*1.5,mcx,66)
        const wy=mt.wy+sin(simTime*1.1+mt.ph)*.6
        const wz=wrapCoord(mt.wz+cos(simTime*.4+mt.ph)*1.5,mcz,66)
        mt.m.position.set(wx,max(.8,wy),wz)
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
