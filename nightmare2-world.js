import * as T from 'three'
import {group as G,box as B,ball as O,disc as D} from './art.js'
import {createVolumetricBeamMat} from './nightmare1-world.js'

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

// ===== Hand-Crafted Procedural Diorama Textures (NO flat plastic blocks!) =====
function makeTextures(){
  // 1. Weathered dark Sydney wooden pier planks with nail heads & sea-mist grime
  const wood=paintRect(256,256,c=>{
    c.fillStyle='#241d1a';c.fillRect(0,0,256,256)
    for(let y=0;y<256;y+=32){
      c.fillStyle=y%64===0?'#2b221d':'#211a17'
      c.fillRect(0,y+2,256,28)
      c.fillStyle='#110d0b';c.fillRect(0,y,256,3)
      c.fillStyle='rgba(255,255,255,0.03)'
      for(let i=0;i<6;i++)c.fillRect((i*47+y)%256,y+8+(i%3)*6,38,2)
      // Rusted nails
      c.fillStyle='#141010'
      c.fillRect(14,y+10,4,4);c.fillRect(236,y+10,4,4)
    }
  })
  wood.wrapS=wood.wrapT=T.RepeatWrapping;wood.repeat.set(6,2)

  // 2. Vintage wooden shipping crate with slats, frame & diagonal brace
  const crate=paintRect(256,256,c=>{
    c.fillStyle='#4a3624';c.fillRect(0,0,256,256)
    for(let y=0;y<256;y+=42){
      c.fillStyle=y%84===0?'#543d29':'#443120';c.fillRect(16,y+2,224,38)
      c.fillStyle='#24180f';c.fillRect(16,y,224,3)
    }
    // Diagonal wooden brace
    c.strokeStyle='#3b2919';c.lineWidth=26
    c.beginPath();c.moveTo(22,22);c.lineTo(234,234);c.stroke()
    // Outer frame + grime vignette
    c.strokeStyle='#2c1e12';c.lineWidth=22;c.strokeRect(11,11,234,234)
    c.fillStyle='#16100a'
    for(const x of [14,236])for(const y of [14,236])c.fillRect(x-4,y-4,8,8)
  })

  // 3. Faded peeling Victorian carnival striped wallpaper with heavy Little-Nightmares top/bottom grime!
  const wall=paintRect(256,256,c=>{
    c.fillStyle='#1c212b';c.fillRect(0,0,256,256)
    for(let x=0;x<256;x+=32){
      c.fillStyle=x%64===0?'#251b24':'#18222c'
      c.fillRect(x,0,18,256)
    }
    // Peeling water stains & top/bottom shadow gradient
    const g=c.createLinearGradient(0,0,0,256)
    g.addColorStop(0,'rgba(4,7,14,0.88)')
    g.addColorStop(.28,'rgba(0,0,0,0.08)')
    g.addColorStop(.78,'rgba(0,0,0,0.18)')
    g.addColorStop(1,'rgba(4,6,10,0.92)')
    c.fillStyle=g;c.fillRect(0,0,256,256)
  })
  wall.wrapS=wall.wrapT=T.RepeatWrapping;wall.repeat.set(16,1)

  // 4. Worn dark checkered vintage toyhouse floor tiles
  const tile=paintRect(256,256,c=>{
    for(let y=0;y<256;y+=64){
      for(let x=0;x<256;x+=64){
        const alt=((x+y)/64)%2===0
        c.fillStyle=alt?'#282c36':'#181c24'
        c.fillRect(x,y,64,64)
        c.strokeStyle='#0d1016';c.lineWidth=3;c.strokeRect(x,y,64,64)
      }
    }
    c.fillStyle='rgba(8,10,16,0.32)'
    c.beginPath();c.ellipse(120,140,88,42,.3,0,PI*2);c.fill()
  })
  tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.repeat.set(14,2)

  // 5. Rusted corrugated iron (gates, cages, vents)
  const rust=paintRect(256,256,c=>{
    c.fillStyle='#3b302d';c.fillRect(0,0,256,256)
    for(let y=0;y<256;y+=16){
      c.fillStyle=y%32===0?'#483933':'#2a2220'
      c.fillRect(0,y,256,8)
    }
    c.fillStyle='rgba(128,58,28,0.28)'
    c.fillRect(30,20,90,110);c.fillRect(150,110,80,120)
  })

  // 6. Soft radial Gaussian glow sprite
  const glow=paintRect(128,128,c=>{
    const g=c.createRadialGradient(64,64,2,64,64,62)
    g.addColorStop(0,'rgba(255,255,255,0.95)')
    g.addColorStop(.3,'rgba(255,240,200,0.45)')
    g.addColorStop(.68,'rgba(255,210,150,0.10)')
    g.addColorStop(1,'rgba(255,200,140,0)')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })

  // 7. Ground Contact Ambient Occlusion shadow pad (grounds every object so nothing looks flat!)
  const ao=paintRect(128,128,c=>{
    const g=c.createRadialGradient(64,64,12,64,64,62)
    g.addColorStop(0,'rgba(2,4,8,0.82)')
    g.addColorStop(.6,'rgba(2,4,8,0.42)')
    g.addColorStop(1,'rgba(2,4,8,0)')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })

  return {wood,crate,wall,tile,rust,glow,ao}
}

function makeGlowSprite(tex,hex,size,opacity=.55){
  const sp=new T.Sprite(new T.SpriteMaterial({
    map:tex,color:hex,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending
  }))
  sp.scale.set(size,size,1)
  return sp
}

function addContactAO(parent,aoTex,x,y,z,sx,sz){
  const m=new T.Mesh(
    new T.PlaneGeometry(sx,sz),
    new T.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false})
  )
  m.rotation.x=-PI/2;m.position.set(x,y+.025,z)
  parent.add(m)
  return m
}

// ===== Hanging Swinging Overhead Work-Lamp (Casts Real 3D Shadows + Soft Volumetric Cone!) =====
function addSwingingLamp(parent,glowTex,x,y,z,colorHex=0xffcf7a,intensity=42,castShadow=true,phase=0){
  const pivot=G(parent,x,y+3.2,z)
  // Cord
  D(pivot,0x14171e,0,-1.55,0,.04,3.1)
  // Vintage rusted metal cone shade
  const shade=new T.Mesh(new T.ConeGeometry(.62,.42,14,1,true),new T.MeshStandardMaterial({color:0x222832,roughness:.7,side:T.DoubleSide}))
  shade.position.set(0,-3.1,0);pivot.add(shade)
  // Glowing bulb
  O(pivot,glowMat(colorHex,1),0,-3.28,0,.16).castShadow=false
  const halo=makeGlowSprite(glowTex,colorHex,2.1,.45)
  halo.position.set(0,-3.28,0);pivot.add(halo)

  // Soft downward volumetric haze cone!
  const vGeo=new T.ConeGeometry(2.6,6.8,20,1,true)
  vGeo.translate(0,-3.4,0);vGeo.rotateX(-PI/2)
  const vCone=new T.Mesh(vGeo,createVolumetricBeamMat(colorHex,.18,6.8))
  vCone.position.set(0,-3.2,0);vCone.rotation.x=PI/2
  pivot.add(vCone)

  // Non-shadow room pool spotlight (real 3D shadow is handled by the single shared roomShadowLight for locked 60fps & zero shader recompiles!)
  const sp=new T.SpotLight(colorHex,intensity,17,.62,.68,1.35)
  sp.position.set(0,-3.2,0)
  sp.castShadow=false
  const tgt=new T.Object3D();tgt.position.set(0,-9.5,0)
  pivot.add(sp,tgt);sp.target=tgt
  return {pivot,sp,vCone,x,y,z,colorHex,wantsShadow:castShadow,phase,baseInt:intensity}
}

// ===== Creepy Articulated Vintage Porcelain/Wooden Toy Mannequin (Freezes Dead Still in Flashlight!) =====
function buildMannequin(parent,aoTex,glowTex,x,y,z,roomId,opts={}){
  const root=G(parent,x,y,z)
  const porcMat=new T.MeshStandardMaterial({color:0xdfd3c0,roughness:.42,metalness:.06})
  const woodMat=new T.MeshStandardMaterial({color:0x634836,roughness:.76})
  const coatMat=new T.MeshStandardMaterial({color:opts.coatHex??0x2d2438,roughness:.88})
  const brassMat=new T.MeshStandardMaterial({color:0xc99c3c,roughness:.35,metalness:.65})
  const darkMat=new T.MeshStandardMaterial({color:0x0f1016,roughness:.3})

  const bodyRoot=G(root,0,0,0)
  // Jointed legs
  const leftLeg=G(bodyRoot,-.26,1.15,0)
  B(leftLeg,woodMat,0,-.55,0,.22,1.12,.22,.05)
  O(leftLeg,woodMat,0,-.55,.04,.14) // Wooden knee ball joint
  const rightLeg=G(bodyRoot,.26,1.15,0)
  B(rightLeg,woodMat,0,-.55,0,.22,1.12,.22,.05)
  O(rightLeg,woodMat,0,-.55,.04,.14)

  // Vintage doll coat torso (3.15m tall — towering eerily over 1.7m Bubu!)
  const torso=G(bodyRoot,0,1.25,0)
  const dress=new T.Mesh(new T.ConeGeometry(.62,1.5,12),coatMat)
  dress.position.y=.65;dress.castShadow=true;torso.add(dress)
  B(torso,coatMat,0,1.1,0,.78,.72,.44,.12)
  // Stitched collar ruff
  D(torso,porcMat,0,1.46,0,.44,.12)

  // Brass Wind-Up Key on Back (spins wildly when moving in darkness, STOPS DEAD when frozen!)
  const windKey=G(torso,0,1.05,-.32)
  B(windKey,brassMat,0,0,-.18,.08,.08,.36,.02)
  const kRing1=new T.Mesh(new T.TorusGeometry(.2,.045,8,16),brassMat);kRing1.position.set(-.18,0,-.34);windKey.add(kRing1)
  const kRing2=new T.Mesh(new T.TorusGeometry(.2,.045,8,16),brassMat);kRing2.position.set(.18,0,-.34);windKey.add(kRing2)

  // Cracked Porcelain Doll Head with Glossy Black Button Eyes & Eerie Tilting Neck
  const head=G(torso,0,1.88,0)
  O(head,porcMat,0,0,0,.4,.46,.38)
  // Dark button eyes + creepy fixed smile
  for(const sx of [-.14,.14]){
    O(head,darkMat,sx,.05,.35,.065,.065,.04).castShadow=false
  }
  const smile=new T.Mesh(new T.TorusGeometry(.11,.02,6,14,PI),darkMat)
  smile.position.set(0,-.1,.35);smile.rotation.z=PI;head.add(smile)
  // Little skewed carnival clown/jester cap!
  const cap=new T.Mesh(new T.ConeGeometry(.34,.62,10),coatMat)
  cap.position.set(.05,.52,0);cap.rotation.z=-.18;head.add(cap)

  // Long Reaching Jointed Wooden Arms (freeze mid-grasp when caught in light!)
  const leftArm=G(torso,-.52,1.32,.05)
  B(leftArm,woodMat,0,-.58,0,.17,1.18,.17,.04)
  O(leftArm,porcMat,0,-1.2,.04,.13,.16,.11)
  const rightArm=G(torso,.52,1.32,.05)
  B(rightArm,woodMat,0,-.58,0,.17,1.18,.17,.04)
  O(rightArm,porcMat,0,-1.2,.04,.13,.16,.11)

  // Soft contact AO pad beneath mannequin
  addContactAO(root,aoTex,0,0,0,1.7,1.7)

  // Warm golden freeze lock-on halo & emissive porcelain head (lights up when frozen by Bubu's flashlight!)
  const freezeGlow=makeGlowSprite(glowTex,0xffe488,2.4,0)
  freezeGlow.position.set(0,2.35,0);root.add(freezeGlow)

  return {
    root,bodyRoot,torso,head,leftLeg,rightLeg,leftArm,rightArm,windKey,porcMat,freezeGlow,
    roomId,
    homePos:new T.Vector3(x,y,z),
    homeYaw:opts.startYaw??-PI/2,
    yaw:opts.startYaw??-PI/2,
    speed:opts.speed??4.6,
    active:false,
    frozen:false,
    freezeGrace:0,
    trapped:false,
    stepPhase:0,
    lastClack:1,
    twitchSeed:Math.random()*20
  }
}

// ===== 2D Raycast helper for Carousel Rotating Clown Spotlight Shadow Fan =====
function rayCircleDist(ox,oz,dx,dz,cx,cz,r,maxD){
  const fx=ox-cx,fz=oz-cz
  const b=2*(fx*dx+fz*dz)
  const c=fx*fx+fz*fz-r*r
  const discr=b*b-4*c
  if(discr<0)return maxD
  const t=(-b-Math.sqrt(discr))/2
  return (t>0&&t<maxD)?t:maxD
}

function createCarouselShadowFan(rays=44){
  const posArr=new Float32Array((rays+2)*3)
  const distArr=new Float32Array(rays+2)
  const sideArr=new Float32Array(rays+2)
  const idx=[]
  for(let i=0;i<rays;i++)idx.push(0,i+1,i+2)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(posArr,3))
  geo.setAttribute('aDist',new T.BufferAttribute(distArr,1))
  geo.setAttribute('aSide',new T.BufferAttribute(sideArr,1))
  geo.setIndex(idx)
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{uColor:{value:new T.Color(0xff4a68)},uOpacity:{value:.38}},
    vertexShader:`
      attribute float aDist; attribute float aSide;
      varying float vDist; varying float vSide;
      void main(){ vDist=aDist; vSide=aSide; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }
    `,
    fragmentShader:`
      varying float vDist; varying float vSide;
      uniform vec3 uColor; uniform float uOpacity;
      void main(){
        float r=smoothstep(0.0,0.06,vDist)*pow(max(0.0,1.0-vDist),1.1);
        float s=smoothstep(1.0,0.72,abs(vSide));
        float a=r*s*uOpacity;
        if(a<0.002)discard;
        gl_FragColor=vec4(uColor,a);
      }
    `
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  return {mesh,mat,posArr,distArr,sideArr,rays}
}

export function buildLunaParkWorld(){
  const scene=new T.Scene()
  scene.background=new T.Color(0x03060c)
  scene.fog=new T.FogExp2(0x040914,.024)
  const tex=makeTextures()

  const solids=[]
  const addSolid=(x,z,w,d,h,low=0,tag='')=>{
    const b=new T.Box3(new T.Vector3(x-w/2,low,z-d/2),new T.Vector3(x+w/2,h,z+d/2))
    b.tag=tag
    solids.push(b)
    return b
  }

  // ===== TRUE LITTLE NIGHTMARES HIGH-CONTRAST DARKNESS (Low Ambient + Selective Dramatic Pools!) =====
  const hemi=new T.HemisphereLight(0x284768,0x060910,.28)
  scene.add(hemi)
  // Very subtle cold moonlight rim from background sea mist so silhouettes gleam!
  const moonRim=new T.DirectionalLight(0x4c88b8,.24)
  moonRim.position.set(18,22,-18)
  scene.add(moonRim)

  const woodMat=new T.MeshStandardMaterial({map:tex.wood,roughness:.76})
  const crateMat=new T.MeshStandardMaterial({map:tex.crate,roughness:.78})
  const wallMat=new T.MeshStandardMaterial({map:tex.wall,roughness:.88})
  const tileMat=new T.MeshStandardMaterial({map:tex.tile,roughness:.58,metalness:.1})
  const rustMat=new T.MeshStandardMaterial({map:tex.rust,roughness:.72,metalness:.35})
  const darkWood=new T.MeshStandardMaterial({color:0x1b1514,roughness:.85})
  const velvetMat=new T.MeshStandardMaterial({color:0x4a1220,roughness:.92})
  const brassMat=new T.MeshStandardMaterial({color:0xc99c3c,roughness:.35,metalness:.68})

  const swingingLamps=[]
  // Single shared high-contrast shadow-casting overhead spotlight (moves seamlessly to the nearest room lamp -> 1 shadow map total, 0 shader recompiles!)
  const roomShadowLight=new T.SpotLight(0xffcf78,34,18,.64,.68,1.35)
  roomShadowLight.castShadow=true
  roomShadowLight.shadow.mapSize.set(512,512)
  roomShadowLight.shadow.bias=-.0018
  roomShadowLight.shadow.camera.near=.8
  roomShadowLight.shadow.camera.far=16
  const roomShadowTarget=new T.Object3D()
  scene.add(roomShadowLight,roomShadowTarget)
  roomShadowLight.target=roomShadowTarget

  // ===== BACKGROUND ABYSS LAYER (z = -6..-16): MISTY SYDNEY HARBOUR BRIDGE & FERRIS WHEEL! =====
  // Dark harbour water beneath Pier (Room 1)
  const water=new T.Mesh(
    new T.PlaneGeometry(60,44),
    new T.MeshStandardMaterial({color:0x071320,roughness:.18,metalness:.45})
  )
  water.rotation.x=-PI/2;water.position.set(14,-1.8,-6)
  scene.add(water)

  // Iconic Sydney Harbour Bridge Silhouette in misty blue-teal distance!
  const bridge=G(scene,8,-1.5,-22)
  const bridgeMat=new T.MeshBasicMaterial({color:0x112236})
  for(const px of [-14,14])B(bridge,bridgeMat,px,6.5,0,3.0,13.5,2.2,0)
  const arch=new T.Mesh(new T.TorusGeometry(14,.65,8,32,PI),bridgeMat)
  arch.position.set(0,3.2,0);bridge.add(arch)
  B(bridge,bridgeMat,0,4.2,0,34,.75,1.2,0)

  // Towering Misty Luna Park Ferris Wheel slowly turning behind Pier!
  const ferris=G(scene,32,12,-18)
  const fRing=new T.Mesh(new T.TorusGeometry(9.5,.28,8,36),new T.MeshBasicMaterial({color:0x23384f}))
  ferris.add(fRing)
  for(let i=0;i<12;i++){
    const a=(i/12)*PI*2
    const spoke=B(ferris,0x1a2c40,cos(a)*4.75,sin(a)*4.75,0,.14,9.5,.14,0)
    spoke.rotation.z=a-PI/2
    O(ferris,glowMat(0xffd27a,.75),cos(a)*9.5,sin(a)*9.5,.1,.28).castShadow=false
  }

  // Toyhouse Back Diorama Wall (x = 25..140, z = -4.6) + High Dark Ceiling (y = 10.5)
  B(scene,wallMat,83,5.2,-4.7,118,11.2,.6,0).receiveShadow=true
  B(scene,0x080c14,83,10.6,0,118,.6,10.5,0)
  // Interior Toyhouse Tile Floor (x = 25..140, y = 0)
  B(scene,tileMat,83,-.25,0,118,.5,9.6,0).receiveShadow=true

  // =========================================================================
  // ROOM 1 (x = 0 .. 26): MISTY PIER & ICONIC GRINNING LUNA PARK MOUTH GATE!
  // =========================================================================
  // Pier Deck West (x = -2..9.8) & Pier Deck East (x = 12.2..25.5) -> 2.4m Broken Pier Jump Gap!
  B(scene,woodMat,3.9,-.25,0,11.8,.5,8.8,0).receiveShadow=true
  B(scene,woodMat,18.9,-.25,0,13.4,.5,8.8,0).receiveShadow=true
  // Wooden pier support pilings into dark harbour water
  for(const px of [0,5,9.2,12.8,17.5,23]){
    for(const pz of [-3.9,3.9])D(scene,darkWood,px,-1.2,pz,.34,2.8)
  }
  // Low Rope Bollards along back edge of pier
  for(const bx of [1.5,6.5,14.5,21.0])D(scene,darkWood,bx,.45,-3.9,.32,.9)

  // Pushable Wooden Shipping Crate (starts at x = 13.8, push right against Ticket Booth at x = 18.2 to climb!)
  const pushCrate=G(scene,14.0,.74,0)
  const pBox=B(pushCrate,crateMat,0,0,0,1.48,1.48,1.48,.06)
  pBox.castShadow=pBox.receiveShadow=true
  addContactAO(pushCrate,tex.ao,0,-.73,0,2.1,2.1)
  const crateSolid=addSolid(14.0,0,1.48,1.48,1.48,0,'pushCrate')
  const crateHome=new T.Vector3(14.0,.74,0)

  // Tall Vintage Ticket Booth blocking Pier (`x = 18.5`, roof y = 2.65 -> climb via Pushable Crate!)
  const booth=G(scene,18.5,0,-.2)
  B(booth,woodMat,0,1.3,0,3.2,2.6,3.4,.08).castShadow=true
  B(booth,0x421a20,0,2.75,0,3.6,.3,3.8,.06) // Booth awning roof
  // Glowing foggy ticket window!
  O(booth,glowMat(0xffcf78,.72),0,1.6,1.72,.8,.55,.06).castShadow=false
  addContactAO(scene,tex.ao,18.5,0,-.2,4.2,4.4)
  addSolid(18.5,-.2,3.2,3.5,2.68,0,'booth')
  // Side wooden barrier fences beside booth so player climbs OVER the booth roof (real 3D verticality!)
  B(scene,rustMat,18.5,1.2,-3.2,1.2,2.4,2.6,.04);addSolid(18.5,-3.2,1.2,2.6,2.4,0,'fence')
  B(scene,rustMat,18.5,1.2,3.0,1.2,2.4,2.8,.04);addSolid(18.5,3.0,1.2,2.8,2.4,0,'fence')

  // Elevated Glowing Circus Signboard Beam (x = 22.3, y = 3.15 -> jump from Ticket Booth roof to pull Mouth Lever!)
  B(scene,woodMat,22.2,3.0,0,2.6,.35,3.2,.05)
  addSolid(22.2,0,2.6,3.2,3.18,2.8,'signBeam')
  // Brass Mouth Gate Lever on Signboard Beam!
  const mouthLever=G(scene,22.8,3.18,-1.1)
  B(mouthLever,rustMat,0,.4,0,.45,.8,.45,.04)
  const mouthHandle=B(mouthLever,brassMat,0,.95,0,.1,.7,.1,.02);mouthHandle.rotation.z=.45
  const mouthLed=O(mouthLever,glowMat(0xff4c65,1),0,.6,.26,.12);mouthLed.castShadow=false

  // ICONIC GLOWING GRINNING LUNA PARK ARCHWAY WALL (x = 25.4)!
  const lunaGate=G(scene,25.4,0,0)
  // Left/Right decorative carnival towers
  B(lunaGate,0x3a2b3d,0,4.5,-3.6,1.6,9.0,2.6,.1)
  B(lunaGate,0x3a2b3d,0,4.5,3.6,1.6,9.0,2.6,.1)
  B(lunaGate,0x3a2b3d,0,6.6,0,1.6,5.0,5.2,.1)
  // Giant Glowing Grinning Moon Face painted facing West (-X) toward Bubu on the Pier!
  const faceTex=paintRect(256,256,c=>{
    c.fillStyle='#e5c888';c.beginPath();c.arc(128,128,118,0,PI*2);c.fill()
    c.strokeStyle='#ffdf7a';c.lineWidth=10;c.stroke()
    // Eerie vintage eyes + red nose + giant grinning mouth
    c.fillStyle='#161522';c.beginPath();c.arc(86,92,16,0,PI*2);c.arc(170,92,16,0,PI*2);c.fill()
    c.fillStyle='#ffe89c';c.beginPath();c.arc(86,92,5,0,PI*2);c.arc(170,92,5,0,PI*2);c.fill()
    c.fillStyle='#c9323f';c.beginPath();c.arc(128,124,18,0,PI*2);c.fill()
    c.fillStyle='#190b12';c.beginPath();c.arc(128,144,68,0,PI);c.fill()
    c.strokeStyle='#fff2cf';c.lineWidth=7;c.beginPath();c.moveTo(64,148);c.lineTo(192,148);c.stroke()
  })
  const facePlane=new T.Mesh(new T.PlaneGeometry(5.6,5.6),new T.MeshBasicMaterial({map:faceTex,transparent:true}))
  facePlane.position.set(-.86,5.6,0);facePlane.rotation.y=-PI/2;lunaGate.add(facePlane)
  // Warm eerie carnival glow radiating from Luna face!
  const lunaLight=new T.PointLight(0xffb858,36,16,1.35);lunaLight.position.set(-2.6,5.2,0);lunaGate.add(lunaLight)
  // Rusted Mouth Iron Gate Bars (lift open when Mouth Lever pulled!)
  const mouthGate=G(scene,25.4,1.9,0)
  B(mouthGate,rustMat,0,0,0,.4,3.8,4.2,.04)
  const mouthGateSolid=addSolid(25.4,0,.7,4.4,3.9,0,'mouthGate')
  // Flanking wall solids at x = 25.4
  addSolid(25.4,-3.5,1.6,2.8,9.0,0,'wall')
  addSolid(25.4,3.5,1.6,2.8,9.0,0,'wall')

  // Pier Overhead Swinging Lanterns
  swingingLamps.push(addSwingingLamp(scene,tex.glow,3.5,4.8,0,0xffcf78,34,true,0))
  swingingLamps.push(addSwingingLamp(scene,tex.glow,15.5,5.0,0,0xffc268,38,true,1.6))

  // =========================================================================
  // ROOM 2 (x = 26 .. 54): FORGOTTEN DOLL DISPLAY HALL (First Flashlight-Freeze Mannequin!)
  // =========================================================================
  // Background Dusty Toy Shelves rising into darkness
  for(const sx of [31,38,45,50]){
    B(scene,darkWood,sx,3.8,-4.1,4.6,7.6,.7,.05)
    for(let sy=1.6;sy<=6.0;sy+=2.1)B(scene,woodMat,sx,sy,-3.7,4.4,.18,.8,0)
  }
  // 2 Elevated Vintage Display Counters (y = 1.65, CRAWLABLE underneath!)
  function addCrawlTable(x,z,w,d){
    const tbl=G(scene,x,0,z)
    B(tbl,woodMat,0,1.56,0,w,.22,d,.05).castShadow=true
    for(const lx of [-w/2+.22,w/2-.22])for(const lz of [-d/2+.22,d/2-.22])B(tbl,darkWood,lx,.75,lz,.22,1.5,0.22,.02)
    addContactAO(scene,tex.ao,x,0,z,w+1.0,d+1.0)
    addSolid(x,z,w,d,1.68,1.42,'tableTop')
  }
  addCrawlTable(34.8,-1.2,4.8,2.6)
  addCrawlTable(47.2,0.2,5.6,2.8)
  // Step crate beside East counter (x = 43.8) so Bubu climbs easily onto East Counter (y = 1.68)!
  B(scene,crateMat,43.8,.5,0.2,1.2,1.0,1.2,.05);addContactAO(scene,tex.ao,43.8,0,0.2,1.7,1.7)
  addSolid(43.8,0.2,1.2,1.2,1.0,0,'stepCrate')

  // Low display plinth where Mannequin #0 stands waiting eerily until Bubu crosses x > 32.5!
  B(scene,0x2c222e,40.8,.08,-2.2,1.8,.16,1.8,.04);addContactAO(scene,tex.ao,40.8,0,-2.2,2.4,2.4)

  // Vent Latch Lever on East Counter (x = 49.0, y = 1.68, z = 0.2) -> opens Elevated Vent Gate at x = 53.6!
  const ventLever=G(scene,49.0,1.68,-.7)
  B(ventLever,rustMat,0,.4,0,.42,.8,.42,.04)
  const ventHandle=B(ventLever,brassMat,0,.92,0,.1,.68,.1,.02);ventHandle.rotation.z=.45
  const ventLed=O(ventLever,glowMat(0xff4c65,1),0,.6,.24,.12);ventLed.castShadow=false

  // Partition Wall between Room 2 & Room 3 (`x = 53.8`) with Elevated Vent Tunnel (`y = 1.68..3.85`, full standing clearance!)
  B(scene,wallMat,53.8,.84,0,1.2,1.68,9.6,0);addSolid(53.8,0,1.2,9.6,1.68,0,'wall')
  B(scene,wallMat,53.8,7.02,0,1.2,6.35,9.6,0);addSolid(53.8,0,1.2,9.6,10.2,3.85,'wall')
  B(scene,wallMat,53.8,2.76,-3.3,1.2,2.25,3.4,0);addSolid(53.8,-3.3,1.2,3.4,3.85,1.6,'wall')
  B(scene,wallMat,53.8,2.76,3.3,1.2,2.25,3.4,0);addSolid(53.8,3.3,1.2,3.4,3.85,1.6,'wall')
  // Vent Grate Blocker (slides up when Vent Lever flipped!)
  const ventGate=B(scene,rustMat,53.8,2.76,0,.35,2.2,3.2,.04)
  const ventGateSolid=addSolid(53.8,0,.6,3.2,3.85,1.68,'ventGate')
  // Elevated bridge leading into & out of Vent (x = 50.0..55.5)
  B(scene,rustMat,52.2,1.58,0,4.8,.2,2.6,.04);addSolid(52.2,0,4.8,2.6,1.68,1.4,'ventFloor')

  swingingLamps.push(addSwingingLamp(scene,tex.glow,33.5,5.6,-.4,0xffe09c,32,true,2.4))
  swingingLamps.push(addSwingingLamp(scene,tex.glow,46.8,5.6,0,0x9fd8f0,26,false,4.1))

  // =========================================================================
  // ROOM 3 (x = 54 .. 84): CLOCKWORK PUPPET WORKSHOP (2-Story Balcony + Iron Birdcage Trap!)
  // =========================================================================
  // Stepped Wooden Workshop Stairs up to Upper Balcony (y = 0 -> 0.95 -> 1.90 -> 2.85)!
  B(scene,woodMat,70.2,.48,-2.0,2.2,.96,2.8,.05);addSolid(70.2,-2.0,2.2,2.8,.96,0,'stair')
  B(scene,woodMat,72.4,.95,-2.0,2.2,1.90,2.8,.05);addSolid(72.4,-2.0,2.2,2.8,1.90,0,'stair')
  // Upper Workshop Balcony (`x = 73.5..82.5, y = 2.85`, plus Catwalk extension left to Cage Lever `x = 67.5..73.5`!)
  B(scene,woodMat,78.0,2.72,-1.6,9.2,.28,4.6,.05).receiveShadow=true
  addSolid(78.0,-1.6,9.2,4.6,2.86,2.55,'balcony')
  B(scene,woodMat,70.2,2.72,-3.3,6.6,.28,2.0,.05)
  addSolid(70.2,-3.3,6.6,2.0,2.86,2.55,'catwalk')
  // Balcony support posts
  for(const px of [74.0,81.8])B(scene,darkWood,px,1.35,.5,.32,2.7,.32,0)

  // Wind-Up Brass Music Box Bait directly beneath Hanging Iron Birdcage (`x = 64.5, z = 0`)!
  const musicBox=G(scene,64.5,0,0)
  B(musicBox,0x5a2824,0,.42,0,1.1,.84,1.1,.06)
  D(musicBox,brassMat,0,.95,0,.38,.22)
  const mbGlow=makeGlowSprite(tex.glow,0xffd778,1.8,.45);mbGlow.position.set(0,1.0,0);musicBox.add(mbGlow)
  addContactAO(scene,tex.ao,64.5,0,0,1.8,1.8)

  // Suspended Rusted Iron Birdcage (`x = 64.5, z = 0`) -> Slams down from y = 4.6 to y = 0 trapping Mannequin #1!
  const cage=G(scene,64.5,4.6,0)
  D(cage,rustMat,0,3.6,0,2.1,.18)
  D(cage,rustMat,0,0,0,2.1,.18)
  for(let i=0;i<10;i++){
    const a=(i/10)*PI*2
    D(cage,rustMat,cos(a)*1.95,1.8,sin(a)*1.95,.07,3.6)
  }
  D(cage,rustMat,0,6.5,0,.05,6.0) // Pulley chain up to ceiling

  // Cage Drop Lever on Upper Catwalk (`x = 67.8, y = 2.86, z = -3.3`)
  const cageLever=G(scene,67.8,2.86,-3.3)
  B(cageLever,rustMat,0,.4,0,.45,.8,.45,.04)
  const cageHandle=B(cageLever,brassMat,0,.92,0,.1,.68,.1,.02);cageHandle.rotation.z=.45
  const cageLed=O(cageLever,glowMat(0xffd65c,1),0,.6,.25,.12);cageLed.castShadow=false

  // Carousel Power Breaker on Upper East Balcony (`x = 80.2, y = 2.86, z = -1.8`)
  const powerLever=G(scene,80.2,2.86,-1.8)
  B(powerLever,rustMat,0,.55,0,.85,1.1,.45,.05)
  const powerHandle=B(powerLever,0xff5268,0,1.05,.25,.12,.68,.12,.02);powerHandle.rotation.x=.55
  const powerLed=O(powerLever,glowMat(0xff4c65,1),0,.85,.28,.14);powerLed.castShadow=false

  // Stage Velvet Gate Wall between Room 3 & Room 4 (`x = 83.6`)
  B(scene,wallMat,83.6,6.8,0,1.2,6.4,9.6,0);addSolid(83.6,0,1.2,9.6,10.0,3.6,'wall')
  B(scene,velvetMat,83.6,1.8,-3.5,1.0,3.6,2.8,0);addSolid(83.6,-3.5,1.0,2.8,3.6,0,'wall')
  B(scene,velvetMat,83.6,1.8,3.5,1.0,3.6,2.8,0);addSolid(83.6,3.5,1.0,2.8,3.6,0,'wall')
  const stageGate=B(scene,rustMat,83.6,1.8,0,.4,3.6,4.2,.04)
  const stageGateSolid=addSolid(83.6,0,.7,4.2,3.6,0,'stageGate')

  swingingLamps.push(addSwingingLamp(scene,tex.glow,64.5,6.0,0,0xffc96b,40,true,1.1))
  swingingLamps.push(addSwingingLamp(scene,tex.glow,78.5,6.4,-1.5,0xffdf94,34,false,3.3))

  // =========================================================================
  // ROOM 4 (x = 84 .. 112): MISTY ROTATING CAROUSEL + SWEEPING CLOWN SPOTLIGHT!
  // =========================================================================
  const carouselCenter=new T.Vector3(98.0,0,0)
  const carouselRadius=6.6
  const carousel=G(scene,carouselCenter.x,0,carouselCenter.z)
  // Spinning painted wooden carousel platform (y = 0.72)
  D(carousel,0x4a232b,0,.36,0,carouselRadius,.72).receiveShadow=true
  D(carousel,brassMat,0,.73,0,carouselRadius-.25,.05)
  // Thick Central Brass Music-Box Pillar (casts REAL dark safe shadow from Clown Spotlight!)
  const pillarR=1.55
  D(carousel,0x6e2532,0,3.4,0,pillarR,5.6).castShadow=true
  D(carousel,brassMat,0,1.4,0,pillarR+.12,.22)
  D(carousel,brassMat,0,5.8,0,carouselRadius+.2,.32)
  // Striped Circus Canopy Cone Overhead
  const canopy=new T.Mesh(new T.ConeGeometry(carouselRadius+.4,2.8,24),velvetMat)
  canopy.position.y=7.2;carousel.add(canopy)
  // Warm Carousel Rim Fairy Bulbs
  for(let i=0;i<16;i++){
    const a=(i/16)*PI*2
    O(carousel,glowMat(0xffdc80,.95),cos(a)*carouselRadius,5.7,sin(a)*carouselRadius,.14).castShadow=false
  }
  // 4 Painted Wooden Carousel Horses on Brass Poles (also cast shadow cover!)
  const horses=[]
  for(let i=0;i<4;i++){
    const a=(i/4)*PI*2+.4
    const hx=cos(a)*4.2,hz=sin(a)*4.2
    D(carousel,brassMat,hx,3.2,hz,.09,5.0)
    const horse=G(carousel,hx,1.65,hz)
    horse.rotation.y=-a
    B(horse,i%2===0?0xd8ccb8:0x9e7458,0,0,0,.65,.78,1.55,.15).castShadow=true
    B(horse,i%2===0?0xd8ccb8:0x9e7458,0,.55,.65,.42,.68,.55,.12)
    B(horse,0x9c1e34,0,.42,0,.7,.18,.68,.04) // Red saddle
    horses.push({node:horse,phase:i*1.5,localX:hx,localZ:hz})
  }
  // Carousel Solid Deck & Central Pillar Collider
  addSolid(carouselCenter.x,carouselCenter.z,12.2,11.6,.74,0,'carouselDeck')
  addSolid(carouselCenter.x,carouselCenter.z,2.9,2.9,6.0,0,'carouselPillar')

  // Golden Car-Trunk Key hanging on Carousel Spire (`x = 98, z = 2.35, y = 1.65`)!
  const keyNode=G(scene,98.0,1.65,2.35)
  D(keyNode,brassMat,0,.22,0,.32,.1)
  B(keyNode,brassMat,0,-.22,0,.12,.68,.08,.02)
  B(keyNode,brassMat,.14,-.38,0,.22,.1,.08,.02)
  keyNode.add(makeGlowSprite(tex.glow,0xffe478,1.8,.55))
  const keyPos=new T.Vector3(98.0,1.65,2.35)

  // Overhead Orbiting Clown Searchlight (casts REAL shadow behind Carousel Central Pillar!)
  const clownLamp=G(scene,carouselCenter.x,6.2,carouselCenter.z)
  const clownSpot=new T.SpotLight(0xff4c6a,160,22,.46,.55,1.2)
  const clownTarget=new T.Object3D()
  scene.add(clownSpot,clownTarget);clownSpot.target=clownTarget
  const clownFan=createCarouselShadowFan(44)
  clownFan.mesh.position.set(carouselCenter.x,.79,carouselCenter.z)
  scene.add(clownFan.mesh)
  // Soft volumetric beam cone for Clown Searchlight
  const cBeamGeo=new T.ConeGeometry(2.8,11.5,22,1,true)
  cBeamGeo.translate(0,-5.75,0);cBeamGeo.rotateX(-PI/2)
  const clownCone=new T.Mesh(cBeamGeo,createVolumetricBeamMat(0xff4c6a,.32,11.5))
  scene.add(clownCone)

  // Locked Exit Gate Wall between Room 4 & Room 5 (`x = 111.4`)
  B(scene,wallMat,111.4,6.6,0,1.2,6.8,9.6,0);addSolid(111.4,0,1.2,9.6,10.0,3.4,'wall')
  B(scene,wallMat,111.4,1.7,-3.5,1.2,3.4,2.8,0);addSolid(111.4,-3.5,1.2,2.8,3.4,0,'wall')
  B(scene,wallMat,111.4,1.7,3.5,1.2,3.4,2.8,0);addSolid(111.4,3.5,1.2,2.8,3.4,0,'wall')
  const exitGate4=B(scene,rustMat,111.4,1.7,0,.42,3.4,4.2,.04)
  const exitGate4Solid=addSolid(111.4,0,.7,4.2,3.4,0,'exitGate4')

  // =========================================================================
  // ROOM 5 (x = 112 .. 139): COLLAPSING TOY CORRIDOR — NON-STOP FINALE CHASE!
  // =========================================================================
  // Obstacle 1 (`x = 120.5`): Fallen Giant ABC Wooden Toy Blocks (h = 1.05 -> JUMP OVER while sprinting!)
  for(let bz=-3.0;bz<=3.0;bz+=1.5){
    B(scene,crateMat,120.5,.52,bz,1.35,1.04,1.35,.06).castShadow=true
    addContactAO(scene,tex.ao,120.5,0,bz,1.8,1.8)
  }
  addSolid(120.5,0,1.35,8.2,1.04,0,'jumpBlock')

  // Obstacle 2 (`x = 126.2`): Half-Fallen Rusted Circus Iron Gate (`low = 1.38` -> DIVE-SLIDE C underneath!)
  B(scene,rustMat,126.2,4.4,0,.7,6.0,9.4,.04)
  addSolid(126.2,0,.75,9.4,7.4,1.38,'slideGate1')

  // Obstacle 3 (`x = 131.6`): Collapsed Toy Shelf Archway (`low = 1.38` -> DIVE-SLIDE C underneath!)
  B(scene,woodMat,131.6,4.2,0,1.6,5.6,9.4,.06)
  addSolid(131.6,0,1.6,9.4,7.0,1.38,'slideGate2')

  // Finale Goal (`x = 137.4`): HALF-OPEN BLACK SYDNEY CAR TRUNK GLOWING WITH WARM SANCTUARY LIGHT!
  const carTrunk=G(scene,137.8,0,0)
  B(carTrunk,0x141b28,0,3.4,0,3.2,4.2,6.4,.35) // Giant black car rear silhouette
  B(carTrunk,0x141b28,0,.6,-2.8,3.2,1.4,1.4,.1)
  B(carTrunk,0x141b28,0,.6,2.8,3.2,1.4,1.4,.1)
  // Warm golden beacon spilling out of the open black car trunk slit!
  const trunkLight=new T.PointLight(0xffcb74,48,14,1.3);trunkLight.position.set(-1.4,1.4,0);carTrunk.add(trunkLight)
  const trunkGlow=makeGlowSprite(tex.glow,0xffd782,4.5,.68);trunkGlow.position.set(-1.3,1.2,0);carTrunk.add(trunkGlow)

  // Finale Red Alarm Corridor Lights (flash wildly once Chase starts!)
  const chaseLights=[118,125,132].map(lx=>{
    const lt=new T.PointLight(0xff2c48,0,16,1.3)
    lt.position.set(lx,5.2,0);scene.add(lt)
    return lt
  })

  // =========================================================================
  // FOREGROUND PARALLAX SILHOUETTE LAYER (z = +5.6..+6.8) -> 2.5D DEPTH WITHOUT BLOCKING PLAYABLE LANE!
  // =========================================================================
  const fgMat=new T.MeshBasicMaterial({color:0x05080f})
  // Mooring posts strictly flanking Pier edges (never blocking Bubu at spawn!)
  for(const fx of [0.2,11.0,25.2]){
    D(scene,fgMat,fx,1.2,6.0,.18,6.5)
  }
  // Overhead hanging rafters & tattered curtain drapes framing top edge + doorway silhouettes!
  for(const fx of [25.4,38,53.8,68,83.6,98,111.4,124,136]){
    B(scene,fgMat,fx,7.4,6.2,1.4,4.2,.35,0)
  }
  for(const fx of [25.4,53.8,83.6,111.4]){
    B(scene,fgMat,fx,2.4,6.2,.65,5.2,.35,0)
  }

  // ===== ARTICULATED MANNEQUINS ACROSS ROOMS 2, 3, & 5 =====
  const mannequins=[
    // Room 2: Lone Tutorial Porcelain Mannequin on Display Pedestal!
    buildMannequin(scene,tex.ao,tex.glow,40.8,0,-2.2,2,{coatHex:0x32223d,speed:4.4,startYaw:-PI/2}),
    // Room 3: Two Workshop Mannequins (Trap #1 in Iron Cage, freeze #2 while pulling power switch!)
    buildMannequin(scene,tex.ao,tex.glow,60.5,0,2.2,3,{coatHex:0x23343d,speed:4.6,startYaw:-PI/2}),
    buildMannequin(scene,tex.ao,tex.glow,75.5,0,2.2,3,{coatHex:0x42242a,speed:4.4,startYaw:-PI/2}),
    // Room 5 Finale Chase Horde (3 Awakened Mannequins bursting behind Bubu!)
    buildMannequin(scene,tex.ao,tex.glow,109.5,0,-1.8,5,{coatHex:0x3a1c28,speed:6.75,startYaw:PI/2}),
    buildMannequin(scene,tex.ao,tex.glow,108.5,0,0.0,5,{coatHex:0x252d42,speed:6.95,startYaw:PI/2}),
    buildMannequin(scene,tex.ao,tex.glow,109.5,0,1.8,5,{coatHex:0x38283e,speed:6.75,startYaw:PI/2})
  ]

  // Dropped Mini Flashlight Prop for 3D Grab Close-Up Cinematic!
  const droppedTorch=G(scene,0,-10,0)
  B(droppedTorch,0x3a4352,0,0,0,.18,.18,.68,.04)
  O(droppedTorch,glowMat(0xffe796,1),0,0,.36,.13).castShadow=false
  const dtl=new T.PointLight(0xffd87c,14,6,1.5);dtl.position.set(0,.1,.5);droppedTorch.add(dtl)
  droppedTorch.visible=false

  // Floating Atmospheric Sea-Fog Dust Motes across the entire 2.5D Diorama!
  const moteCount=180
  const moteGeo=new T.BufferGeometry()
  const moteArr=new Float32Array(moteCount*3)
  for(let i=0;i<moteCount;i++){
    moteArr[i*3]=Math.random()*140
    moteArr[i*3+1]=.4+Math.random()*7.5
    moteArr[i*3+2]=(Math.random()-.5)*9.0
  }
  moteGeo.setAttribute('position',new T.BufferAttribute(moteArr,3))
  const motes=new T.Points(moteGeo,new T.PointsMaterial({color:0x9ad2e8,size:.09,transparent:true,opacity:.42}))
  scene.add(motes)

  // Mutable Room Mechanism State
  let carouselAngle=0,clownAngle=0
  let mouthOpen=0,ventOpen=0,cageY=4.6,stageOpen=0,gate4Open=0

  return {
    scene,solids,tex,
    pushCrate,crateSolid,crateHome,
    mouthLever,mouthHandle,mouthLed,mouthGate,mouthGateSolid,
    ventLever,ventHandle,ventLed,ventGate,ventGateSolid,
    musicBox,cage,cageLever,cageHandle,cageLed,
    powerLever,powerHandle,powerLed,stageGate,stageGateSolid,
    carousel,carouselCenter,carouselRadius,pillarR,horses,keyNode,keyPos,
    clownSpot,clownTarget,clownFan,clownCone,
    exitGate4,exitGate4Solid,
    chaseLights,mannequins,droppedTorch,
    get carouselAngle(){return carouselAngle},
    get clownAngle(){return clownAngle},
    raiseCage(){
      cageY=4.6;cage.position.y=4.6
      cageHandle.rotation.z=.45;cageLed.material.color.setHex(0xffd65c)
    },
    // Compute live world position & look-dir of the Orbiting Carousel Clown Searchlight!
    getClownBeam(){
      const r=8.2
      const ox=carouselCenter.x+cos(clownAngle)*r
      const oz=carouselCenter.z+sin(clownAngle)*r
      const dirX=-cos(clownAngle),dirZ=-sin(clownAngle)
      return {ox,oz,dirX,dirZ,yaw:Math.atan2(dirX,dirZ),halfAngle:.34,range:15.2}
    },
    resetRoomMechanics(roomIdx,st){
      if(roomIdx===1){
        pushCrate.position.copy(crateHome)
        crateSolid.min.set(crateHome.x-.74,0,crateHome.z-.74)
        crateSolid.max.set(crateHome.x+.74,1.48,crateHome.z+.74)
        st.mouthUnlocked=false;mouthOpen=0
        mouthGate.position.y=1.9
        mouthGateSolid.min.set(25.05,0,-2.2);mouthGateSolid.max.set(25.75,3.9,2.2)
        mouthHandle.rotation.z=.45;mouthLed.material.color.setHex(0xff4c65)
      }else if(roomIdx===2){
        st.ventUnlocked=false;ventOpen=0
        ventGate.position.y=2.76
        ventGateSolid.min.set(53.5,1.68,-1.6);ventGateSolid.max.set(54.1,3.85,1.6)
        ventHandle.rotation.z=.45;ventLed.material.color.setHex(0xff4c65)
      }else if(roomIdx===3){
        st.cageDropped=false;cageY=4.6;cage.position.y=4.6
        st.musicBoxTimer=0
        st.powerOn=false;stageOpen=0
        stageGate.position.y=1.8
        stageGateSolid.min.set(83.25,0,-2.1);stageGateSolid.max.set(83.95,3.6,2.1)
        cageHandle.rotation.z=.45;cageLed.material.color.setHex(0xffd65c)
        powerHandle.rotation.x=.55;powerLed.material.color.setHex(0xff4c65)
      }else if(roomIdx===4){
        st.hasKey=false;st.gate4Unlocked=false;gate4Open=0
        keyNode.visible=true
        exitGate4.position.y=1.7
        exitGate4Solid.min.set(111.05,0,-2.1);exitGate4Solid.max.set(111.75,3.4,2.1)
      }else if(roomIdx===5){
        st.chaseStarted=false
      }
      // Reset mannequins belonging to this room cleanly to their starting pedestals!
      for(const m of mannequins){
        if(m.roomId===roomIdx){
          m.root.position.copy(m.homePos)
          m.yaw=m.homeYaw;m.root.rotation.y=m.yaw
          m.active=false;m.frozen=false;m.freezeGrace=0;m.trapped=false
          m.porcMat.emissive.setHex(0x000000);m.porcMat.emissiveIntensity=0
          m.freezeGlow.material.opacity=0
          m.torso.rotation.set(0,0,0)
          m.head.rotation.set(0,0,0)
          m.leftArm.rotation.set(0,0,0)
          m.rightArm.rotation.set(0,0,0)
          m.leftLeg.rotation.set(0,0,0)
          m.rightLeg.rotation.set(0,0,0)
        }
      }
    },
    update(t,dt,st,playerX=0){
      // Slowly rotate distant misty Luna Park Ferris Wheel (visible near Pier)
      if(playerX<45)ferris.rotation.z=t*.12
      // Modulate intensity instead of toggling .visible so Three.js NEVER recompiles shaders mid-gameplay!
      lunaLight.intensity=playerX<38?36:0
      trunkLight.intensity=playerX>110?48:0

      // Room-culled overhead swinging work-lamps + 1 shared shadow-casting lamp for silky 60fps!
      let bestShadowLamp=null,bestDist=Infinity
      for(const l of swingingLamps){
        const d=abs(l.x-playerX)
        const near=d<26
        l.vCone.visible=near
        if(!near){l.sp.intensity=0;continue}
        l.pivot.rotation.z=sin(t*1.15+l.phase)*.075
        const fl=sin(t*17+l.phase)*sin(t*6.3+l.phase)>.84?.45:1
        l.sp.intensity=l.baseInt*fl
        if(l.wantsShadow&&d<bestDist){bestDist=d;bestShadowLamp=l}
      }
      if(bestShadowLamp){
        const sway=sin(t*1.15+bestShadowLamp.phase)*.075
        roomShadowLight.color.setHex(bestShadowLamp.colorHex)
        roomShadowLight.intensity=bestShadowLamp.sp.intensity*.85
        bestShadowLamp.sp.intensity*=.25
        roomShadowLight.position.set(bestShadowLamp.x,bestShadowLamp.y,bestShadowLamp.z)
        roomShadowTarget.position.set(bestShadowLamp.x+sin(sway)*6.5,bestShadowLamp.y-6.5,bestShadowLamp.z)
      }else{
        roomShadowLight.intensity=0
      }

      // Room 1 Mouth Gate Animation
      if(st.mouthUnlocked&&mouthOpen<1){
        mouthOpen=min(1,mouthOpen+dt*.9)
        mouthGate.position.y=1.9+mouthOpen*3.9
        mouthHandle.rotation.z=-.45;mouthLed.material.color.setHex(0x52f2a8)
        if(mouthOpen>.6){mouthGateSolid.min.set(999,999,999);mouthGateSolid.max.set(999,999,999)}
      }

      // Room 2 Vent Gate Animation
      if(st.ventUnlocked&&ventOpen<1){
        ventOpen=min(1,ventOpen+dt*1.35)
        ventGate.position.y=2.76+ventOpen*2.35
        ventHandle.rotation.z=-.45;ventLed.material.color.setHex(0x52f2a8)
        if(ventOpen>.55){ventGateSolid.min.set(999,999,999);ventGateSolid.max.set(999,999,999)}
      }

      // Room 3 Iron Cage Slam & Music Box Glow
      if(st.cageDropped&&cageY>0){
        cageY=max(0,cageY-dt*19)
        cage.position.y=cageY
        cageHandle.rotation.z=-.45;cageLed.material.color.setHex(0x52f2a8)
      }
      mbGlow.scale.setScalar(st.musicBoxTimer>0?(2.4+sin(t*12)*.4):1.5)

      // Room 3 Stage Curtain Gate
      if(st.powerOn&&stageOpen<1){
        stageOpen=min(1,stageOpen+dt*.95)
        stageGate.position.y=1.8+stageOpen*3.8
        powerHandle.rotation.x=-.45;powerLed.material.color.setHex(0x52f2a8)
        if(stageOpen>.6){stageGateSolid.min.set(999,999,999);stageGateSolid.max.set(999,999,999)}
      }

      // Room 4 Rotating Vintage Carousel + Real Shadow-Casting Orbiting Clown Searchlight!
      carouselAngle+=dt*.36
      carousel.rotation.y=carouselAngle
      for(const h of horses){
        h.node.position.y=1.65+sin(t*2.4+h.phase)*.32
      }
      keyNode.visible=!st.hasKey
      if(!st.hasKey){
        keyNode.rotation.y=t*2.4
        keyNode.position.y=1.65+sin(t*3.2)*.14
      }

      // Orbit Clown Searchlight slowly around carousel rim & update 44-ray real-time pillar shadow fan!
      clownAngle-=dt*.46
      const nearCarousel=abs(carouselCenter.x-playerX)<28
      clownSpot.intensity=nearCarousel?160:0
      clownFan.mesh.visible=nearCarousel
      clownCone.visible=nearCarousel
      if(nearCarousel){
        const cb=this.getClownBeam()
        clownSpot.position.set(cb.ox,5.4,cb.oz)
        clownTarget.position.set(carouselCenter.x-cb.dirX*2.5,.75,carouselCenter.z-cb.dirZ*2.5)
        clownCone.position.set(cb.ox,5.4,cb.oz)
        clownCone.lookAt(carouselCenter.x,.75,carouselCenter.z)

        // Update Real-Time Shadow Fan clipped against Central Brass Pillar (`pillarR`)!
        const {posArr,distArr,sideArr,rays}=clownFan
        posArr[0]=cb.ox-carouselCenter.x;posArr[1]=0;posArr[2]=cb.oz-carouselCenter.z
        distArr[0]=0;sideArr[0]=0
        for(let i=0;i<=rays;i++){
          const side=(i/rays)*2-1
          const a=cb.yaw+side*cb.halfAngle
          const dx=sin(a),dz=cos(a)
          const hit=rayCircleDist(cb.ox,cb.oz,dx,dz,carouselCenter.x,carouselCenter.z,pillarR,cb.range)
          const wx=cb.ox+dx*hit,wz=cb.oz+dz*hit
          const k=(i+1)*3
          posArr[k]=wx-carouselCenter.x
          posArr[k+1]=0
          posArr[k+2]=wz-carouselCenter.z
          distArr[i+1]=hit/cb.range
          sideArr[i+1]=side
        }
        clownFan.mesh.geometry.attributes.position.needsUpdate=true
        clownFan.mesh.geometry.attributes.aDist.needsUpdate=true
        clownFan.mesh.geometry.attributes.aSide.needsUpdate=true
      }

      // Room 4 Exit Gate
      if(st.gate4Unlocked&&gate4Open<1){
        gate4Open=min(1,gate4Open+dt*1.1)
        exitGate4.position.y=1.7+gate4Open*3.6
        if(gate4Open>.6){exitGate4Solid.min.set(999,999,999);exitGate4Solid.max.set(999,999,999)}
      }

      // Room 5 Flashing Red Finale Chase Corridor Lights
      for(let i=0;i<chaseLights.length;i++){
        chaseLights[i].intensity=st.chaseStarted?(sin(t*13+i*2)>0?46:8):0
      }

      // Gentle drifting fog dust motes
      const ma=moteGeo.attributes.position
      for(let i=0;i<moteCount;i++){
        moteArr[i*3+1]+=.16*dt
        if(moteArr[i*3+1]>8.0)moteArr[i*3+1]=.3
      }
      ma.needsUpdate=true
    }
  }
}
