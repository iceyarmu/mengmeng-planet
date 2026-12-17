import * as T from 'three'
import {group as G,box as B,ball as O,disc as D,fastBox as FB,fastDisc as FD,paint} from './art.js'
import {makePostcardTexture} from './story-core.js'
import {
  createZoneManager,
  createShadowFollower,
  createInstancedBatch,
  createAtmosphereAlongZ
} from './world-stream.js'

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

function makeOceanMaterial(deepHex,shallowHex,shimmerHex){
  return new T.ShaderMaterial({
    transparent:true,
    uniforms:{
      uTime:{value:0},
      uDeep:{value:new T.Color(deepHex)},
      uShallow:{value:new T.Color(shallowHex)},
      uShimmer:{value:new T.Color(shimmerHex)}
    },
    vertexShader:`
      uniform float uTime;
      varying vec2 vUv;
      varying float vWave;
      varying vec3 vWorld;
      void main(){
        vUv=uv;
        vec3 p=position;
        float w=sin(p.x*.12+uTime*1.7)*.22+cos(p.z*.11-uTime*1.35)*.20+sin((p.x+p.z)*.08+uTime*2.1)*.12;
        p.y+=w;
        vWave=w;
        vec4 wp=modelMatrix*vec4(p,1.0);
        vWorld=wp.xyz;
        gl_Position=projectionMatrix*viewMatrix*wp;
      }
    `,
    fragmentShader:`
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uShimmer;
      varying vec2 vUv;
      varying float vWave;
      varying vec3 vWorld;
      void main(){
        float crest=smoothstep(-.25,.35,vWave);
        vec3 col=mix(uDeep,uShallow,crest*.72);
        float moonBand=exp(-pow((vWorld.x-10.0)*.016,2.0))*smoothstep(140.0,-340.0,vWorld.z);
        float glint=pow(max(0.0,sin(vWorld.x*.45+uTime*2.4)*cos(vWorld.z*.52-uTime*1.9)),4.0);
        col+=uShimmer*(glint*.26+moonBand*crest*.42);
        float foam=smoothstep(.34,.48,vWave);
        col=mix(col,vec3(.93,.98,1.0),foam*.32);
        float edgeFade=1.0-smoothstep(280.0,490.0,length(vWorld.xz-vec2(0.0,-100.0)));
        gl_FragColor=vec4(col,mix(.92,.65,1.0-edgeFade));
      }
    `
  })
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
  O(root,glowMat(0xffdf8e,.24),0,0,0,1.02).castShadow=false
  return root
}

function buildCaptainPenguin(parent,x,y,z){
  const root=G(parent,x,y,z)
  const navy=0x233352,white=0xfbfcff,orange=0xff9c33,gold=0xffd86b
  O(root,navy,0,.78,0,.46,.58,.42)
  O(root,white,0,.72,.22,.34,.46,.24)
  O(root,navy,0,1.45,0,.38,.36,.36)
  for(const s of [-1,1]){
    O(root,0x1a1d24,s*.14,1.5,.31,.05)
    O(root,0xffffff,s*.14-.01,1.52,.35,.018).castShadow=false
    O(root,navy,s*.48,.78,0,.14,.38,.18).rotation.z=s*.25
    O(root,orange,s*.2,.14,.14,.16,.1,.24)
  }
  const beak=new T.Mesh(new T.ConeGeometry(.12,.34,8),new T.MeshStandardMaterial({color:orange}))
  beak.rotation.x=PI/2;beak.position.set(0,1.38,.44);root.add(beak)
  FD(root,0xffffff,0,1.82,0,.38,.16)
  FD(root,navy,0,1.72,.08,.36,.08)
  O(root,gold,0,1.82,.35,.07)
  return root
}

// =========================================================================
// WORLD A: COLOSSAL 340-UNIT SYDNEY HARBOUR NIGHT VOYAGE!
// Darling Pier (Z=+30) -> Opera Peninsula (X=+58,Z=-65) -> Hornby Cliff (X=-58,Z=-152) -> Harbour Bridge Strait (Z=-242)!
// =========================================================================
export function buildSydneyHarbourWorld(){
  const scene=new T.Scene()
  scene.background=new T.Color(0x09152e)
  scene.fog=new T.Fog(0x0c1b3a,145,760)

  const stream=createZoneManager(scene)
  const allSolids=[]
  const hooks=[]
  const buttons=[]

  const makeBox=(x,z,w,d,h,low=0,tag='')=>{
    const b=new T.Box3(new T.Vector3(x-w/2,low,z-d/2),new T.Vector3(x+w/2,h,z+d/2))
    b.tag=tag
    allSolids.push(b)
    return b
  }

  // Dynamic Maritime Atmosphere Shift as you sail North toward the Pacific!
  const atmosphere=createAtmosphereAlongZ(scene,[
    {z:30,  bg:0x0c1936,fog:0x102145,near:145,far:720}, // Darling Harbour: warm harbour lights
    {z:-65, bg:0x0a1733,fog:0x0e2044,near:160,far:760}, // Opera House Bay: crisp moonlit gold
    {z:-152,bg:0x08142b,fog:0x0c1d3d,near:155,far:780}, // Hornby Cliff: deep dramatic headland
    {z:-245,bg:0x0b1c3e,fog:0x142c54,near:175,far:860}  // Pacific Strait: glowing blue-gold horizon
  ])

  // Lighting + Scrolling Shadow Follower
  const hemi=new T.HemisphereLight(0x96bfff,0x2a3b5e,1.42)
  scene.add(hemi)
  const moonLight=new T.DirectionalLight(0xc8e0ff,1.6)
  scene.add(moonLight,moonLight.target)
  const shadowFollower=createShadowFollower(moonLight,{
    offset:new T.Vector3(28,46,-28),
    halfSize:34,
    mapSize:2048,
    near:4,
    far:145
  })

  // =========================================================================
  // PERMANENT VISTA LAYER: 1000m OCEAN + CBD SKYLINE + LUNA PARK + STARS!
  // =========================================================================
  const vista=G(scene)

  // Glowing Giant Southern Moon + Halo
  O(vista,glowMat(0xfff5cc),56,110,-390,14).castShadow=false
  O(vista,glowMat(0xffe6a3,.18),56,110,-390,28).castShadow=false

  // Instanced Starry Southern Sky Dome (220 stars + Southern Cross!)
  const starItems=[]
  for(let i=0;i<220;i++){
    const a=i*2.39996
    const r=260+((i*31)%220)
    const sy=48+((i*19)%145)
    const sc=.8+(i%3)*.55
    starItems.push({
      x:cos(a)*r,y:sy,z:sin(a)*r-110,
      sx:sc,sy:sc,sz:sc,
      color:i%3===0?0xfff6d6:i%3===1?0xaad6ff:0xffd8e8
    })
  }
  vista.add(createInstancedBatch(new T.OctahedronGeometry(.65,0),new T.MeshBasicMaterial({color:0xffffff}),starItems))

  // Vast Animated GLSL Night Ocean (1000 x 1000!)
  const oceanMat=makeOceanMaterial(0x092447,0x19628a,0xffe8a6)
  const oceanGeo=new T.PlaneGeometry(1000,1000,96,96)
  oceanGeo.rotateX(-PI/2)
  const ocean=new T.Mesh(oceanGeo,oceanMat)
  ocean.position.set(0,.5,-110)
  vista.add(ocean)
  FB(vista,0x12263b,0,-.6,-110,1000,.5,1000) // Deep seabed

  // Instanced Illuminated Sydney CBD Harbourfront Skyline (South-East & South-West shores!)
  const bldgItems=[]
  const winItems=[]
  const skylineRing=[
    // South Circular Quay / CBD Skyline behind Darling Pier (z: +95 -> +140)
    ...Array.from({length:18},(_,i)=>({x:-135+i*16,z:110+(i%3)*12,w:10+(i%3)*2.5,h:28+((i*17)%44)})),
    // Far East Headland & City towers (x: +140 -> +185)
    ...Array.from({length:12},(_,i)=>({x:155+(i%2)*18,z:50-i*28,w:11+(i%2)*3,h:22+((i*13)%32)})),
    // Far West North Shore & Balmain hills/towers (x: -155 -> -190)
    ...Array.from({length:12},(_,i)=>({x:-155-(i%2)*18,z:40-i*26,w:12+(i%3)*3,h:18+((i*11)%28)}))
  ]
  for(const b of skylineRing){
    bldgItems.push({x:b.x,y:b.h/2-2,z:b.z,sx:b.w,sy:b.h,sz:b.w,color:0x172442})
    for(let wy=5;wy<b.h-4;wy+=5.5){
      winItems.push({x:b.x,y:wy,z:b.z-(b.z>60?b.w*.52:0),sx:b.w*.72,sy:1.2,sz:b.w*.72,color:wy%11<5?0xffe096:0x8be6ff})
    }
  }
  vista.add(createInstancedBatch(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0xffffff,roughness:.85}),bldgItems))
  vista.add(createInstancedBatch(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xffffff}),winItems))

  // Rotating 3D Luna Park Harbour Ferris Wheel glowing across the West Bay (-118, 22, -72)!
  const ferris=G(vista,-118,24,-72)
  ferris.rotation.y=.52
  const ferrisWheel=G(ferris)
  ferrisWheel.add(new T.Mesh(new T.TorusGeometry(19,.55,8,36),glowMat(0xffd27a,.95)))
  ferrisWheel.add(new T.Mesh(new T.TorusGeometry(13,.32,6,28),glowMat(0x8aefff,.85)))
  for(let i=0;i<12;i++){
    const a=i*PI/6
    const sp=FB(ferrisWheel,0x92a8cf,cos(a)*9.5,sin(a)*9.5,0,19,.28,.28)
    sp.rotation.z=a
    O(ferrisWheel,glowMat(i%2?0xff7da0:0xffe484),cos(a)*19,sin(a)*19,0,1.05).castShadow=false
  }
  for(const s of [-1,1]){
    const leg=FB(ferris,0x3a486b,s*7,-14,-1.2,1.1,28,1.1)
    leg.rotation.z=s*.25
  }

  // Scenic Sea-Lane Channel Guide Buoys tracing Pier -> Opera -> Lighthouse -> Bridge!
  const laneCoords=[
    [14,-12],[26,-34],            // Pier -> Opera House lane
    [18,-86],[-12,-112],[-32,-130], // Opera -> Hornby Lighthouse lane
    [-26,-162]                     // Lighthouse -> Bridge approach
  ]
  const laneBuoys=laneCoords.map(([lx,lz],i)=>{
    const nd=G(vista,lx,1.5,lz)
    FD(nd,i%2?0xd63649:0x2e8bc0,0,0,0,.65,2.2)
    O(nd,glowMat(i%2?0xffdf88:0x7ef2ff),0,1.65,0,.48).castShadow=false
    return nd
  })

  // Scenic Sea Arch Rock Islet mid-harbour (x = 4, z = -102) to sail around/under!
  const seaArch=G(vista,4,0,-102)
  FD(seaArch,0x495b6e,-9,4.5,0,3.8,11)
  FD(seaArch,0x495b6e,9,4.5,0,3.8,11)
  const archTop=new T.Mesh(new T.TorusGeometry(9,2.4,8,20,PI),new T.MeshStandardMaterial({color:0x586b7d,roughness:.9}))
  archTop.position.y=7.5;seaArch.add(archTop)

  // Distant Harbor Ferry silhouette cruising slowly across the far east bay!
  const ferry=G(vista,98,1.2,-120)
  FB(ferry,0x29695b,0,.9,0,4.5,2.0,15)
  FB(ferry,0xfff6e0,0,2.5,0,3.8,1.4,11)
  FB(ferry,glowMat(0xffe188,.95),0,2.6,0,4.0,.6,9.5)

  // Helper to add grapple hooks per zone
  function addZoneHook(parent,zoneHooks,id,x,y,z,kind,label,radius=11.0){
    const node=G(parent,x,y,z)
    O(node,glowMat(0xff6c82),0,0,0,.3).castShadow=false
    const ring=new T.Mesh(new T.TorusGeometry(.6,.085,8,24),glowMat(0xffd785,.95))
    node.add(ring)
    const hk={id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius}
    zoneHooks.push(hk)
    hooks.push(hk)
    return hk
  }

  // =========================================================================
  // ZONE 1: DARLING HARBOUR WOODEN PIER & LOW-TIDE SANDBAR (Z: +42 -> -12)
  // =========================================================================
  const z1Group=G(scene)
  const z1Solids=[],z1Hooks=[]
  const z1Solid=(x,z,w,d,h,low=0,tag='')=>{const b=makeBox(x,z,w,d,h,low,tag);z1Solids.push(b);return b}

  const pierWood=0x8d5b3e,plankCol=0xa86f4d,brass=0xe8b959
  B(z1Group,plankCol,0,2.35,30.0,24.0,.5,12.0,.14)
  z1Solid(0,30.0,24.0,12.0,2.6,0,'pier')
  for(const px of [-10.5,-5.2,0,5.2,10.5])for(const pz of [24.6,35.4]){
    FD(z1Group,0x5e3b28,px,1.5,pz,.48,3.8)
    FD(z1Group,brass,px,3.15,pz,.36,.26)
  }
  for(const lx of [-9.4,9.4]){
    FD(z1Group,0x252d3d,lx,4.8,34.4,.18,4.6)
    O(z1Group,glowMat(0xffe192),lx,7.2,34.4,.48).castShadow=false
    const pl=new T.PointLight(0xffcb78,40,20,1.4)
    pl.position.set(lx,6.8,33.6);z1Group.add(pl)
  }
  // Low-Tide wooden ramp stairs down onto seabed sandbar (x=-4.6, z=24 -> 18.4, flush overlap!)
  for(let i=0;i<5;i++){
    const sy=2.2-i*.34,sz=23.4-i*1.1
    B(z1Group,pierWood,-4.6,sy/2,sz,3.6,sy,1.30,.08)
    z1Solid(-4.6,sz,3.6,1.30,sy,0,'pierStair')
  }

  // Captain Penguin 企企 on Pier
  const penguin=buildCaptainPenguin(z1Group,5.4,2.6,27.0)
  penguin.rotation.y=-.5

  // West Harbour Crane (-9.4, 2.6, 26.2) -> swings INWARD onto Pier with Boat Rudder Gear!
  const craneBase=G(z1Group,-9.4,2.6,26.2)
  B(craneBase,0xc93a44,0,1.4,0,1.8,2.8,1.8,.12)
  const craneBoom=G(craneBase,0,2.6,0)
  B(craneBoom,0xffbe42,0,1.6,-2.4,.55,.55,6.2,.08).rotation.x=.42
  const craneRope=FD(craneBoom,0xfff3d4,0,.25,-4.9,.07,1.0)
  craneRope.scale.y=5.3
  const rudderCrate=G(craneBoom,0,-3.0,-4.9)
  B(rudderCrate,0xb87644,0,0,0,1.4,1.2,1.4,.12)
  const rudderGear=new T.Mesh(new T.TorusGeometry(.42,.12,8,16),new T.MeshStandardMaterial({color:0xffd86b,emissive:0x8a5808}))
  rudderGear.position.set(0,.85,0)
  rudderCrate.add(rudderGear)
  z1Solid(-9.4,26.2,2.0,2.0,5.5,2.6)
  addZoneHook(z1Group,z1Hooks,'crane-pull',-9.4,6.2,23.2,'crane','红丝带拉动码头起重机吊起船舵！',10.5)

  // Exposed Low-Tide Coral Sandbar & Giant Clamshell Chest (flush under Pier Stairs z=19.6 -> 7.6!)
  const sandCol=0xdcc196,reefCol=0x5c6d78
  O(z1Group,sandCol,.8,.1,13.5,9.4,1.4,7.6)
  z1Solid(.8,13.6,15.0,12.0,.82,0,'sandbar')
  O(z1Group,reefCol,-3.6,.7,10.5,1.6,.9,1.4)
  O(z1Group,reefCol,6.4,.7,13.8,1.7,1.0,1.5)
  const clamGroup=G(z1Group,3.2,.82,11.8)
  O(clamGroup,0xf0a6c0,0,.3,0,1.55,.45,1.4)
  const clamTop=G(clamGroup,0,.55,-.95)
  O(clamTop,0xf7bcd0,0,.22,.95,1.55,.48,1.4)
  const lensGem=G(clamGroup,0,.9,0)
  const lensMesh=new T.Mesh(new T.OctahedronGeometry(.54,0),new T.MeshStandardMaterial({color:0x9cf7ff,emissive:0x3ec4ff,emissiveIntensity:1.1,roughness:.1}))
  lensGem.add(lensMesh)
  O(lensGem,glowMat(0xb8f6ff,.35),0,0,0,.88).castShadow=false

  // =========================================================================
  // ZONE 2: COLOSSAL 3D SYDNEY OPERA HOUSE PENINSULA (East: x=+58, z=-65)
  // =========================================================================
  const z2Group=G(scene)
  const z2Solids=[]
  const z2Solid=(x,z,w,d,h,low=0,tag='')=>{const b=makeBox(x,z,w,d,h,low,tag);z2Solids.push(b);return b}

  const opera=G(z2Group,58.0,0,-65.0)
  // Broad Granite Waterfront Podium (32 x 36, y=2.5)
  B(opera,0x857d75,0,1.25,0,32.0,2.5,36.0,.28)
  z2Solid(58.0,-65.0,32.0,36.0,2.54,0,'operaPodium')
  // West Harbourside Docking Quay (x = 40.5, z = -62, y = 2.8)
  B(opera,0xb2a596,-17.5,1.4,3.0,5.2,2.8,10.0,.16)
  z2Solid(40.5,-62.0,5.2,10.0,2.84,0,'operaDock')
  // Grand Ceremonial Opera Stairs up to Shell Terrace (y = 2.5 -> 5.4)
  for(let i=0;i<5;i++){
    const sy=2.54+(i+1)*.57
    B(opera,0xd9cdbe,-11.5+i*1.6,sy/2,0,1.7,sy,18.0,.06)
    z2Solid(46.5+i*1.6,-65.0,1.7,18.0,sy,0,'operaStair')
  }
  B(opera,0xd9cdbe,4.5,2.7,0,19.0,5.4,28.0,.18)
  z2Solid(62.5,-65.0,19.0,28.0,5.44,0,'operaDeck')

  // Iconic Macro-Scale White Sculpted Opera Shell Vaults (up to 16m tall!) + Golden Glass Foyers!
  const shellMat=new T.MeshStandardMaterial({color:0xfbf6ec,roughness:.26,metalness:.06})
  const glassMat=new T.MeshStandardMaterial({color:0xffca72,emissive:0xd98426,emissiveIntensity:.9,roughness:.18})
  const shellSpecs=[
    [4.5,5.4,-8.5,8.6,14.5,7.4,-.22],
    [3.5,5.4,-2.0,7.2,12.0,6.2,-.18],
    [3.2,5.4, 3.8,5.8, 9.2,5.2,-.14],
    [7.2,5.4, 9.2,6.6,10.5,5.6, .20],
    [8.8,5.4,-11.5,5.6,8.8,5.0, .18]
  ]
  for(const [sx,sy,sz,w,h,d,tilt] of shellSpecs){
    const sNode=G(opera,sx,sy,sz)
    const domeGeo=new T.SphereGeometry(1,24,18,0,PI,0,PI*.58)
    const shell=new T.Mesh(domeGeo,shellMat)
    shell.scale.set(w*.62,h,d*.68)
    shell.rotation.set(0,-PI/2,tilt)
    shell.castShadow=true;shell.receiveShadow=true
    sNode.add(shell)
    const glass=new T.Mesh(new T.PlaneGeometry(d*1.05,h*.62),glassMat)
    glass.position.set(-w*.36,h*.32,0)
    glass.rotation.y=-PI/2
    sNode.add(glass)
  }
  const operaLight=new T.PointLight(0xffcb78,90,44,1.35)
  operaLight.position.set(48,12,-65);z2Group.add(operaLight)

  // Collectible Warm Lighthouse Wick on Grand Opera Promenade (51.0, 6.2, -65.0)
  const wickProp=G(z2Group,51.0,6.2,-65.0)
  FD(wickProp,brass,0,-.32,0,.5,.28)
  O(wickProp,glowMat(0xffe178),0,.25,0,.38,.62,.38).castShadow=false
  O(wickProp,glowMat(0xffbe55,.32),0,.25,0,.95).castShadow=false

  // Hidden Sydney Opera Polaroid tucked behind south-east shells (68.0, 6.3, -53.5)
  const operaPhoto=makePolaroid3D(z2Group,68.0,6.3,-53.5,makePostcardTexture('harbour-sail'),-PI/2)

  // =========================================================================
  // ZONE 3: TOWERING HORNBY LIGHTHOUSE CLIFF & SEA-STACK OVERLOOK (West: x=-58, z=-152)
  // =========================================================================
  const z3Group=G(scene)
  const z3Solids=[],z3Hooks=[]
  const z3Solid=(x,z,w,d,h,low=0,tag='')=>{const b=makeBox(x,z,w,d,h,low,tag);z3Solids.push(b);return b}

  // Dramatic Sandstone Headland Cliff (radius 13.5, y=5.0)
  FD(z3Group,0x8c7763,-58.0,2.5,-152.0,13.5,5.0)
  z3Solid(-58.0,-152.0,22.0,22.0,5.02,0,'lhCliff')
  // High-Tide Wooden Lighthouse Cliff Dock (-44.0, y=4.68, z=-147.0) — boat dock at High Tide!
  B(z3Group,plankCol,-44.0,4.4,-147.0,7.5,.5,7.6,.14)
  z3Solid(-44.0,-147.0,7.5,7.6,4.68,0,'lhDock')

  // Iconic Towering Red-and-White Vertical-Striped Hornby Lighthouse! (y: 5.0 -> 20.2)
  const lh=G(z3Group,-58.0,5.0,-152.0)
  const lhStripeTex=paint(c=>{
    for(let i=0;i<8;i++){
      c.fillStyle=i%2?'#d62839':'#fff7eb'
      c.fillRect(i*64,0,64,512)
    }
  })
  const tower=new T.Mesh(
    new T.CylinderGeometry(2.6,3.5,14.8,32),
    new T.MeshStandardMaterial({map:lhStripeTex,roughness:.58})
  )
  tower.position.y=7.4;tower.castShadow=true;tower.receiveShadow=true
  lh.add(tower)
  z3Solid(-58.0,-152.0,4.6,4.6,19.8,5.0,'lhTower')

  // Climbable Grand Spiral Wooden Staircase wrapping around the Lighthouse (20 flush steps, y = 5.65 -> 20.09)!
  const lhSteps=20
  for(let i=0;i<lhSteps;i++){
    const a=.25+i*.36
    const r=4.55
    const sx=-58.0+cos(a)*r,sz=-152.0+sin(a)*r
    const sy=5.65+i*.76
    const stp=B(z3Group,plankCol,sx,sy-.18,sz,2.8,.36,2.8,.08)
    stp.rotation.y=-a
    z3Solid(sx,sz,2.8,2.8,sy,sy-.45,'lhStair')
  }
  // Lighthouse Top Lantern Balcony (y = 20.25, one-way under-clearance handled in physics so stairs never bonk!)
  FD(lh,0x252d3e,0,15.0,0,4.8,.48)
  z3Solid(-58.0,-152.0,8.6,8.6,20.25,19.85,'lhBalcony')
  const lanternGlass=new T.Mesh(
    new T.CylinderGeometry(2.1,2.1,3.2,20),
    new T.MeshStandardMaterial({color:0xfff2c2,transparent:true,opacity:.38,roughness:.1})
  )
  lanternGlass.position.y=16.8;lh.add(lanternGlass)
  const domeRoof=new T.Mesh(new T.ConeGeometry(2.75,2.4,20),new T.MeshStandardMaterial({color:0xc81f38}))
  domeRoof.position.y=19.6;lh.add(domeRoof)

  // COLOSSAL 165-Meter Rotating Volumetric Golden Lighthouse Beam sweeping across the entire Harbour!
  const beamPivot=G(lh,0,16.8,0)
  const beamCore=O(beamPivot,glowMat(0xffe68a),0,0,0,.85)
  beamCore.castShadow=false
  const beamGeo=new T.ConeGeometry(16.0,165,24,1,true)
  beamGeo.translate(0,-82.5,0)
  beamGeo.rotateX(PI/2)
  const beamCone=new T.Mesh(
    beamGeo,
    new T.MeshBasicMaterial({color:0xffe48c,transparent:true,opacity:.18,side:T.DoubleSide,depthWrite:false})
  )
  beamPivot.add(beamCone)
  beamPivot.visible=false
  const lhLight=new T.PointLight(0xffe084,0,75,1.15)
  lhLight.position.set(-58.0,22.0,-152.0);z3Group.add(lhLight)

  // Panoramic Sea-Stack Overlook Island (-72, y=13.5, z=-132) reached via Bubu's Red Ribbon Grapple!
  FD(z3Group,0x8c7763,-72.0,6.75,-132.0,4.4,13.5)
  z3Solid(-72.0,-132.0,7.8,7.8,13.54,0,'overlook')
  addZoneHook(z3Group,z3Hooks,'overlook-swing',-65.5,15.2,-140.5,'swing','红丝带荡向海崖观景孤峰！',16.5)

  // =========================================================================
  // ZONE 4: COLOSSAL 160m SYDNEY HARBOUR BRIDGE STRAIT (North Horizon: Z = -242)
  // =========================================================================
  const z4Group=G(scene)
  const bridge=G(z4Group,0,0,-242.0)
  const steel=new T.MeshStandardMaterial({color:0x607694,roughness:.5,metalness:.38})
  const stone=new T.MeshStandardMaterial({color:0xa39582,roughness:.85})
  // Massive Roadway Deck spanning 170m wide at y = 21.0!
  FB(bridge,steel,0,21.0,0,170,1.6,7.6)
  // Twin Iconic Monumental Granite Pylons (x = ±48, towering 45m tall!)
  for(const px of [-48,48]){
    FB(bridge,stone,px,21.5,0,10.5,45.0,12.5)
    FB(bridge,0x7d7061,px,43.0,0,11.6,2.4,13.6)
    O(bridge,glowMat(0xffdf88),px,45.2,0,.9).castShadow=false
  }
  // Batched Parabolic Steel Arch + Hangers + Warm Bridge Deck Lamps (ultra-low Draw Calls!)
  const ribItems=[],hangerItems=[],lampItems=[]
  const bSegs=28
  for(let i=0;i<bSegs;i++){
    const t0=i/bSegs,t1=(i+1)/bSegs
    const x0=-46+t0*92,x1=-46+t1*92
    const y0=21.0+sin(t0*PI)*28.0,y1=21.0+sin(t1*PI)*28.0
    const len=hypot(x1-x0,y1-y0),ang=Math.atan2(y1-y0,x1-x0)
    ribItems.push({x:(x0+x1)/2,y:(y0+y1)/2,z:0,rz:ang,sx:len+.4,sy:1.6,sz:5.2})
    const ly0=17.5+sin(t0*PI)*22.5,ly1=17.5+sin(t1*PI)*22.5
    ribItems.push({x:(x0+x1)/2,y:(ly0+ly1)/2,z:0,rz:Math.atan2(ly1-ly0,x1-x0),sx:len+.4,sy:1.05,sz:4.4})
    if(i>1&&i<bSegs-1){
      const hLen=max(.8,ly0-21.0)
      hangerItems.push({x:x0,y:(21.0+ly0)/2,z:2.2,sx:.28,sy:hLen,sz:.28})
      hangerItems.push({x:x0,y:(21.0+ly0)/2,z:-2.2,sx:.28,sy:hLen,sz:.28})
      if(i%2===0)lampItems.push({x:x0,y:22.6,z:4.1,sx:.55,sy:.55,sz:.55})
    }
  }
  bridge.add(createInstancedBatch(new T.BoxGeometry(1,1,1),steel,ribItems))
  bridge.add(createInstancedBatch(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0x869cb8}),hangerItems))
  bridge.add(createInstancedBatch(new T.SphereGeometry(1,8,6),glowMat(0xffdf88),lampItems))

  // Glowing Pacific Horizon Goal Arch towering right under the Bridge Center!
  const goalGate=new T.Mesh(
    new T.TorusGeometry(9.5,.45,10,40,PI),
    glowMat(0x7af4cf,.88)
  )
  goalGate.position.set(0,3.6,-242.0)
  z4Group.add(goalGate)

  // ===== 5 GLOWING CHANNEL BUOY GATES (95m High-Speed Slalom into the Pacific!) =====
  const buoyGates=[
    {id:0,x:-18.0,z:-170.0,passed:false},
    {id:1,x: 10.0,z:-188.0,passed:false},
    {id:2,x:-10.0,z:-206.0,passed:false},
    {id:3,x:  8.0,z:-224.0,passed:false},
    {id:4,x:  0.0,z:-241.0,passed:false}
  ].map(g=>{
    const node=G(scene,g.x,2.5,g.z)
    for(const s of [-1,1]){
      FD(node,0xd62839,s*5.2,0,0,.62,2.4)
      O(node,glowMat(0x7af4cf),s*5.2,1.65,0,.52).castShadow=false
    }
    const arch=new T.Mesh(new T.TorusGeometry(5.2,.2,8,32,PI),glowMat(g.id===4?0xffe185:0x7af4cf,.85))
    arch.position.y=1.0
    node.add(arch)
    node.visible=false
    return {...g,node,arch}
  })

  // Dramatic Volumetric Sea Fog Wall hovering before the Strait until Beijing Hairdryer blows it away!
  const fogBank=G(scene,0,6.5,-195.0)
  const fogMat=new T.MeshStandardMaterial({color:0xb8cae6,transparent:true,opacity:.7,roughness:1})
  const fogPuffs=[]
  for(let i=0;i<18;i++){
    const fx=(i-8.5)*7.5,fz=sin(i*1.6)*7.5,fy=cos(i*2.1)*2.4
    const p=O(fogBank,fogMat,fx,fy,fz,7.8+(i%3)*1.8,5.2,7.2)
    p.castShadow=false
    fogPuffs.push({mesh:p,bx:fx})
  }

  // ===== SAILABLE 3D WOODEN SAILBOAT「红丝带号」=====
  const boat=G(scene,-2.0,0.8,20.5)
  boat.rotation.y=PI
  B(boat,0x9e5f3c,0,.45,0,3.1,.98,6.0,.34)
  FB(boat,0xc81f38,0,.78,0,3.2,.18,6.1)
  B(boat,0xd6a674,0,.85,-.15,2.6,.18,5.0,.08)
  FD(boat,0x6e4228,0,1.25,-.65,.14,.72)
  const helmWheel=new T.Mesh(new T.TorusGeometry(.46,.065,8,20),new T.MeshStandardMaterial({color:0xc98a4b}))
  helmWheel.position.set(0,1.6,-.72);helmWheel.rotation.x=-.35;boat.add(helmWheel)
  FD(boat,0x73442a,0,3.2,1.15,.13,4.9)
  makePanel(boat,0,3.55,1.32,2.5,3.0,c=>{
    c.fillStyle='#fff6e2';c.fillRect(0,0,512,512)
    c.strokeStyle='#c81f38';c.lineWidth=22;c.strokeRect(18,18,476,476)
    c.fillStyle='#c81f38';c.font='bold 160px sans-serif';c.textAlign='center'
    c.fillText('♥',256,285)
    c.fillStyle='#59342a';c.font='bold 48px sans-serif'
    c.fillText('红丝带号',256,395)
  },0,0)
  O(boat,glowMat(0xffe188),0,1.45,2.85,.28).castShadow=false
  const boatWake=new T.Mesh(new T.TorusGeometry(2.6,.14,8,28),glowMat(0xcaf4ff,.55))
  boatWake.rotation.x=PI/2;boatWake.position.y=.12;boat.add(boatWake)

  // ===== 3 HIDDEN RED-RIBBON BUTTONS IN SYDNEY HARBOUR =====
  const btnSpecs=[
    {id:0,x:-3.5,y:1.55,z:10.5,label:'低潮暗礁沉锚旁的红丝带纽扣'},
    {id:1,x:56.0,y:6.3, z:-74.5,label:'悉尼歌剧院贝壳阶梯上的红丝带纽扣'},
    {id:2,x:-72.0,y:14.4,z:-132.0,label:'灯塔海崖观景孤峰上的红丝带纽扣'}
  ]
  for(const sp of btnSpecs){
    const mesh=makeButtonToken(scene,sp.x,sp.y,sp.z)
    buttons.push({...sp,baseY:sp.y,mesh,collected:false})
  }

  // ===== REGISTER 4 GRAND MARITIME ZONES =====
  stream.register({
    id:'pier',label:'达令港木码头 · 启航港湾',
    zMin:-12,zMax:45,group:z1Group,solids:z1Solids,hooks:z1Hooks
  })
  stream.register({
    id:'opera',label:'悉尼歌剧院半岛 · 暖光贝壳',
    zMin:-105,zMax:-20,group:z2Group,solids:z2Solids,hooks:[]
  })
  stream.register({
    id:'lighthouse',label:'霍恩比灯塔巨崖 · 240° 领航塔',
    zMin:-192,zMax:-105,group:z3Group,solids:z3Solids,hooks:z3Hooks
  })
  stream.register({
    id:'bridge',label:'悉尼港大桥海峡 · 驶向太平洋',
    zMin:-280,zMax:-192,group:z4Group,solids:[],hooks:[],alwaysVisible:true
  })

  // Water height target by tideLevel (0=Low 0.5, 1=Mid 2.3, 2=High 4.4)
  const tideHeights=[.5,2.3,4.4]
  let waterY=.5
  let craneProg=0,clamProg=0

  // Exact geometry: from Hornby Lighthouse (-58, -152) to Bridge Center (0, -242):
  // dx = +58, dz = -90 -> cone at rotY points (-sin(rotY), -cos(rotY)) -> target rotY = atan2(-58, 90) = -0.5724 rad
  const BRIDGE_ALIGN_RAD=Math.atan2(-58,90)

  return {
    scene,stream,shadowFollower,atmosphere,
    solids:allSolids,hooks,buttons,
    ocean,boat,boatWake,penguin,clamTop,lensGem,wickProp,operaPhoto,
    beamPivot,lhLight,buoyGates,fogBank,fogMat,goalGate,rudderCrate,craneBoom,
    get waterY(){return waterY},
    update(t,dt,st,focusPos){
      const focus=focusPos||new T.Vector3(0,2.6,30)
      stream.updateFocus(focus,t,dt,st,{wideView:true})
      atmosphere.apply(focus.z)
      shadowFollower.update(focus,dt)

      oceanMat.uniforms.uTime.value=t
      const targetY=tideHeights[st.tideLevel]??.5
      waterY=T.MathUtils.damp(waterY,targetY,3.2,dt)
      ocean.position.y=waterY

      // Permanent Vista motion (Luna Park Ferris Wheel, distant harbour ferry, bobbing channel buoys!)
      ferrisWheel.rotation.z=t*.22
      ferry.position.z=-40-((t*7.5)%240)
      ferry.position.y=waterY+.4+sin(t*2.1)*.1
      laneBuoys.forEach((b,i)=>{b.position.y=waterY+.2+sin(t*2.4+i)*.15})

      if(st.cranePulled&&craneProg<1){
        craneProg=min(1,craneProg+dt*1.1)
        craneBoom.rotation.y=-craneProg*1.75
        rudderCrate.position.y=-3.0+craneProg*1.0
        const ropeTop=2.9,ropeBot=rudderCrate.position.y+.6
        craneRope.scale.y=max(.2,ropeTop-ropeBot)
        craneRope.position.y=(ropeTop+ropeBot)*.5
      }
      rudderCrate.visible=!st.hasRudder

      if(st.clamOpen&&clamProg<1){
        clamProg=min(1,clamProg+dt*2.4)
        clamTop.rotation.x=-clamProg*1.35
      }
      lensGem.visible=!st.hasLens
      if(lensGem.visible){lensGem.rotation.y=t*2.4;lensGem.position.y=.9+sin(t*3)*.15}

      wickProp.visible=!st.hasWick
      if(wickProp.visible){wickProp.rotation.y=t*2;wickProp.position.y=6.2+sin(t*3.2)*.16}

      operaPhoto.visible=!st.photoOpera
      if(operaPhoto.visible)operaPhoto.rotation.y=-PI/2+sin(t*1.5)*.14

      // Colossal 165m Lighthouse beam rotation! Locks dead-center onto Harbour Bridge at 240°!
      beamPivot.visible=st.lighthouseLit
      if(st.lighthouseLit){
        lhLight.intensity=T.MathUtils.damp(lhLight.intensity,180,4,dt)
        const targetAng=BRIDGE_ALIGN_RAD-((st.beamAngle-240)*PI)/180
        beamPivot.rotation.y=T.MathUtils.damp(beamPivot.rotation.y,targetAng,5,dt)
      }

      // Fog wall parts wide dramatically when Beijing Hairdryer Trade Wind is active!
      const clear=st.tradeWindTimer>0||st.completed
      fogMat.opacity=T.MathUtils.damp(fogMat.opacity,clear?.04:.72,2.2,dt)
      fogPuffs.forEach((fp,i)=>{
        const shift=clear?(i<9?-48:48):0
        fp.mesh.position.x=T.MathUtils.damp(fp.mesh.position.x,fp.bx+shift+sin(t*.7+i)*1.8,2.0,dt)
      })
      fogBank.visible=fogMat.opacity>.06

      // 5 Channel Buoy Gates float smoothly on tide!
      for(const g of buoyGates){
        g.node.visible=st.lighthouseAligned&&!g.passed
        g.node.position.y=waterY+.25
        g.arch.scale.setScalar(1+.06*sin(t*4+g.id))
      }

      // Boat gently bobs on ocean surface
      boat.position.y=max(.82,waterY+.16)+sin(t*2.4)*.1
      boat.rotation.z=sin(t*1.9)*.045
      boatWake.visible=st.tideLevel>=1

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

// =========================================================================
// WORLD B: BEIJING COZY TILED BATHROOM (Intact Tactile Remote Control Hub!)
// =========================================================================
export function buildBeijingBathWorld(){
  const scene=new T.Scene()
  scene.background=new T.Color(0x223648)
  scene.fog=new T.FogExp2(0x25394c,.012)

  const solids=[]
  const hooks=[]
  const buttons=[]
  const addSolid=(x,z,w,d,h,low=0,tag='')=>{
    const b=new T.Box3(new T.Vector3(x-w/2,low,z-d/2),new T.Vector3(x+w/2,h,z+d/2))
    b.tag=tag
    solids.push(b)
    return b
  }

  scene.add(new T.HemisphereLight(0xeef8ff,0xffd7c2,1.42))
  const lamp=new T.PointLight(0xffe1a8,105,28,1.4)
  lamp.position.set(0,9.2,-3.0);scene.add(lamp)
  const dir=new T.DirectionalLight(0xfff4dd,1.15)
  dir.position.set(10,18,8)
  dir.castShadow=true;dir.shadow.mapSize.set(2048,2048)
  Object.assign(dir.shadow.camera,{left:-18,right:18,top:18,bottom:-18,far:50})
  scene.add(dir)

  const tileTex=paint(c=>{
    c.fillStyle='#f6efe4';c.fillRect(0,0,512,512)
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      c.fillStyle=(i+j)%2?'#d9f0ea':'#f9f3e8'
      c.fillRect(i*64+3,j*64+3,58,58)
    }
  })
  tileTex.wrapS=tileTex.wrapT=T.RepeatWrapping;tileTex.repeat.set(4,4)
  FB(scene,new T.MeshStandardMaterial({map:tileTex,roughness:.45}),0,-.12,0,26,.24,24)

  const wallTex=paint(c=>{
    c.fillStyle='#dff3ee';c.fillRect(0,0,512,512)
    c.strokeStyle='#b8dfd6';c.lineWidth=4
    for(let i=0;i<=8;i++){
      c.beginPath();c.moveTo(i*64,0);c.lineTo(i*64,512);c.stroke()
      c.beginPath();c.moveTo(0,i*64);c.lineTo(512,i*64);c.stroke()
    }
  })
  wallTex.wrapS=wallTex.wrapT=T.RepeatWrapping;wallTex.repeat.set(3,2)
  const wallMat=new T.MeshStandardMaterial({map:wallTex,roughness:.5})
  const wDefs=[[0,6,-12,26,12,0],[0,6,12,26,12,PI],[-13,6,0,24,12,PI/2],[13,6,0,24,12,-PI/2]]
  for(const [x,y,z,w,h,ry] of wDefs){
    const wg=G(scene,x,0,z);wg.rotation.y=ry
    FB(wg,wallMat,0,y,-.2,w,h,.4)
  }

  B(scene,0xf59eb5,2.5,.04,6.2,6.4,.08,4.0,.04).castShadow=false

  // 1. GIANT CLAWFOOT BATHTUB WITH DYNAMIC RESONANT TIDE WATER
  const tubX=-6.2,tubZ=-2.5
  const porcelain=0xfffbf4,brass=0xebb956
  B(scene,porcelain,tubX,1.6,tubZ-5.2,9.2,3.2,.8,.22)
  B(scene,porcelain,tubX,1.6,tubZ+5.2,9.2,3.2,.8,.22)
  B(scene,porcelain,tubX-4.4,1.6,tubZ,.8,3.2,11.2,.22)
  B(scene,porcelain,tubX+4.4,1.6,tubZ,.8,3.2,11.2,.22)
  addSolid(tubX,tubZ-5.2,9.2,.8,3.25)
  addSolid(tubX,tubZ+5.2,9.2,.8,3.25)
  addSolid(tubX-4.4,tubZ,.8,11.2,3.25)
  addSolid(tubX+4.4,tubZ,.8,11.2,3.25)
  B(scene,0xffcf88,0.55,.54,tubZ,1.4,1.08,3.0,.16)
  addSolid(0.55,tubZ,1.4,3.0,1.08)
  B(scene,0xffbd6b,-0.65,1.08,tubZ,1.5,2.16,3.0,.18)
  addSolid(-0.65,tubZ,1.5,3.0,2.16)
  B(scene,0xfff2dc,tubX+2.1,.52,tubZ,1.4,1.05,3.2,.16)
  addSolid(tubX+2.1,tubZ,1.4,3.2,1.05)
  B(scene,0xffe8c6,tubX+3.3,1.07,tubZ,1.4,2.15,3.2,.16)
  addSolid(tubX+3.3,tubZ,1.4,3.2,2.15)

  const tubWaterMat=makeOceanMaterial(0x3ba6c9,0x7ce6f0,0xffffff)
  const tubGeo=new T.PlaneGeometry(8.2,9.6,24,24)
  tubGeo.rotateX(-PI/2)
  const tubWater=new T.Mesh(tubGeo,tubWaterMat)
  tubWater.position.set(tubX,.9,tubZ)
  scene.add(tubWater)

  const duck=G(scene,tubX-1.5,1.2,tubZ-1.8)
  O(duck,0xffd738,0,.45,0,1.25,.85,1.45)
  O(duck,0xffd738,0,1.25,.85,.72,.68,.72)
  O(duck,0xff8224,0,1.18,1.52,.36,.2,.42)
  for(const s of [-1,1])O(duck,0x221b20,s*.32,1.38,1.36,.09)
  B(scene,0xfff3dc,-11.6,4.8,-4.5,2.2,.45,3.2,.1)
  addSolid(-11.6,-4.5,2.2,3.2,5.05,4.55,'tubNiche')

  const faucet=G(scene,tubX,3.2,tubZ-5.3)
  FD(faucet,brass,0,.6,0,.32,1.2)
  B(faucet,brass,0,1.1,.65,.44,.38,1.4,.14)
  FD(faucet,0xf05868,-1.1,.35,0,.38,.3)
  FD(faucet,0x4bb5f0,1.1,.35,0,.38,.3)

  const tideCanvas=document.createElement('canvas')
  tideCanvas.width=512;tideCanvas.height=256
  const tideCtx=tideCanvas.getContext('2d')
  const tideTex=new T.CanvasTexture(tideCanvas)
  tideTex.colorSpace=T.SRGBColorSpace
  const tideSign=new T.Mesh(new T.PlaneGeometry(4.2,2.1),new T.MeshBasicMaterial({map:tideTex}))
  tideSign.position.set(tubX,6.0,-11.7)
  scene.add(tideSign)
  function updateTideSign(level,highUnlocked){
    tideCtx.fillStyle='#19354d';tideCtx.fillRect(0,0,512,256)
    tideCtx.strokeStyle='#ffd985';tideCtx.lineWidth=10;tideCtx.strokeRect(8,8,496,240)
    tideCtx.textAlign='center'
    tideCtx.fillStyle='#9cf4ff';tideCtx.font='bold 36px sans-serif'
    tideCtx.fillText('🌊 悉尼潮汐共振水阀',256,66)
    const names=['低潮 · 露出暗礁沙洲','中潮 · 浮起红丝带帆船','高潮 · 靠上灯塔悬崖码头']
    tideCtx.fillStyle='#ffe48c';tideCtx.font='bold 38px sans-serif'
    tideCtx.fillText(names[level],256,144)
    tideCtx.fillStyle=highUnlocked?'#8ff7bf':'#ffb4a8';tideCtx.font='bold 26px sans-serif'
    tideCtx.fillText(highUnlocked?'✓ 高压总阀已压下（三档全开）':'🔒 高潮需吸水变重压下黄铜总阀',256,210)
    tideTex.needsUpdate=true
  }
  updateTideSign(0,false)

  // 2. WET-WEIGHT BRASS PRESSURE PLATE & PUDDLE
  const puddle=FD(scene,new T.MeshStandardMaterial({color:0x66d8f2,transparent:true,opacity:.68,roughness:.1}),1.4,.03,1.2,1.9,.05)
  FD(scene,0x785636,5.2,.12,1.2,1.6,.24)
  const plateDisc=FD(scene,brass,5.2,.38,1.2,1.35,.26)
  makePanel(scene,5.2,.53,1.2,1.5,1.5,c=>{
    c.clearRect(0,0,512,512)
    c.fillStyle='#245a7d';c.font='bold 180px sans-serif';c.textAlign='center'
    c.fillText('💧',256,260)
    c.fillStyle='#5c3114';c.font='bold 64px sans-serif'
    c.fillText('重压总阀',256,390)
  },0,-PI/2,true)

  // 3. WALL-MOUNTED PINK HAIRDRYER & TOWEL LOFT
  const dryer=G(scene,11.2,2.2,-3.5)
  B(dryer,0xff86ab,0,0,0,1.9,1.1,1.1,.34)
  B(dryer,0xffaec8,-1.15,0,0,.6,.85,.85,.12)
  B(dryer,0xff86ab,.2,-.95,0,.65,1.15,.65,.2)
  const dryerWind=Array.from({length:7},(_,i)=>{
    const w=FB(scene,glowMat(0xffe6a6,.6),9.2-i*.9,2.1+(i%3-.5)*.45,-3.5+(i%2-.5)*.7,.8,.07,.07)
    w.visible=false;return w
  })
  B(scene,0x94d9ce,9.8,.8,3.6,2.4,1.6,2.4,.22)
  addSolid(9.8,3.6,2.4,2.4,1.62)
  B(scene,0xfff3dc,11.2,3.4,1.2,2.8,.4,3.4,.1)
  addSolid(11.2,1.2,2.8,3.4,3.62,3.2)
  B(scene,0xfff3dc,11.2,5.6,4.8,2.8,.4,3.8,.1)
  addSolid(11.2,4.8,2.8,3.8,5.82,5.4,'towelLoft')

  // 4. VANITY CABINET + STEAMY MIRROR + LOW UNDER-CABINET CRAWL
  B(scene,0xfff7ec,3.8,2.25,-10.2,7.2,2.1,2.8,.16)
  addSolid(3.8,-10.2,7.2,2.8,3.3,1.2,'vanity')
  for(const lx of [.5,7.1]){
    FB(scene,0xd9c7b2,lx,.6,-10.2,.5,1.2,2.4)
    addSolid(lx,-10.2,.5,2.4,1.2)
  }
  B(scene,brass,3.8,6.1,-11.72,6.8,4.2,.18,.08)
  makePanel(scene,3.8,6.1,-11.6,6.2,3.6,c=>{
    const g=c.createLinearGradient(0,0,0,512)
    g.addColorStop(0,'#172d52');g.addColorStop(1,'#3b6d96')
    c.fillStyle=g;c.fillRect(0,0,512,512)
    c.strokeStyle='#ffe28c';c.lineWidth=10;c.strokeRect(18,18,476,476)
    c.fillStyle='#ffe89c';c.textAlign='center'
    c.font='bold 44px sans-serif';c.fillText('★ 霍恩比灯塔领航图 ★',256,115)
    c.fillStyle='#9ef7ff';c.font='bold 92px monospace';c.fillText('240° ↗',256,265)
    c.fillStyle='#fff6df';c.font='bold 36px sans-serif';c.fillText('光束对准：海港大桥中央航道',256,385)
  })
  const steamLayer=new T.Mesh(
    new T.PlaneGeometry(6.2,3.6),
    new T.MeshBasicMaterial({color:0xeef7ff,transparent:true,opacity:.92})
  )
  steamLayer.position.set(3.8,6.1,-11.55)
  scene.add(steamLayer)

  const bathPhoto=makePolaroid3D(scene,-11.6,5.9,-4.5,makePostcardTexture('lighthouse-240'),PI/2)
  const soap=B(scene,0xff96b8,1.8,.16,4.8,1.2,.32,.75,.14)

  function addHook(id,x,y,z,kind,label,radius=9.5){
    const node=G(scene,x,y,z)
    O(node,glowMat(0x9cf0ff),0,0,0,.26).castShadow=false
    const ring=new T.Mesh(new T.TorusGeometry(.52,.075,8,24),glowMat(0xfff1a8,.92))
    node.add(ring)
    hooks.push({id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius})
  }
  addHook('mirror-wipe',3.8,6.0,-10.8,'mirror','白帽绳拉毛巾擦净雾气大镜子',10.0)

  const btnSpecs=[
    {id:3,x:11.2,y:6.55,z:4.8,label:'高毛巾架顶层的红丝带纽扣（吹干才能跳上来！）'},
    {id:4,x:-11.6,y:5.65,z:-2.8,label:'高水位浴缸壁龛里的红丝带纽扣'},
    {id:5,x:3.8,y:.58,z:-10.2,label:'洗手台柜底暗道里的红丝带纽扣'}
  ]
  for(const sp of btnSpecs){
    const mesh=makeButtonToken(scene,sp.x,sp.y,sp.z)
    buttons.push({...sp,baseY:sp.y,mesh,collected:false})
  }

  const tubWaterHeights=[.9,1.95,2.95]
  let curTubY=.9,steamAlpha=.92

  return {
    scene,solids,hooks,buttons,
    tubWater,duck,plateDisc,dryerWind,steamLayer,bathPhoto,soap,
    tubCenter:{x:tubX,z:tubZ},
    updateTideSign,
    get tubY(){return curTubY},
    update(t,dt,st){
      tubWaterMat.uniforms.uTime.value=t
      const ty=tubWaterHeights[st.tideLevel]??.9
      curTubY=T.MathUtils.damp(curTubY,ty,3.5,dt)
      tubWater.position.y=curTubY
      duck.position.y=curTubY-.12+sin(t*2.5)*.08
      duck.rotation.y=.4+sin(t*1.1)*.18
      plateDisc.position.y=T.MathUtils.damp(plateDisc.position.y,st.highUnlocked?.18:.38,8,dt)
      if(st.mirrorWiped){
        steamAlpha=T.MathUtils.damp(steamAlpha,0,5,dt)
        steamLayer.material.opacity=steamAlpha
        steamLayer.visible=steamAlpha>.02
        const mh=hooks.find(h=>h.id==='mirror-wipe')
        if(mh)mh.active=false
      }
      const blowing=st.dryerBlowing||st.tradeWindTimer>0
      dryerWind.forEach((w,i)=>{
        w.visible=blowing
        if(blowing)w.position.x=9.8-((t*11+i*1.3)%8.5)
      })
      bathPhoto.visible=!st.photoBath
      if(bathPhoto.visible)bathPhoto.rotation.y=PI/2+sin(t*1.5)*.14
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
