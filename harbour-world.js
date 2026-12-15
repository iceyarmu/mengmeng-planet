import * as T from 'three'
import {group as G,box as B,ball as O,disc as D,paint} from './art.js'
import {makePostcardTexture} from './story-core.js'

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
        float w=sin(p.x*.24+uTime*1.8)*.16+cos(p.z*.21-uTime*1.4)*.15+sin((p.x+p.z)*.16+uTime*2.3)*.09;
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
        float crest=smoothstep(-.18,.28,vWave);
        vec3 col=mix(uDeep,uShallow,crest*.72);
        float moonBand=exp(-pow((vWorld.x-2.0)*.055,2.0))*smoothstep(-48.0,22.0,-vWorld.z);
        float glint=pow(max(0.0,sin(vWorld.x*1.1+uTime*2.6)*cos(vWorld.z*1.3-uTime*2.1)),4.0);
        col+=uShimmer*(glint*.28+moonBand*crest*.42);
        float foam=smoothstep(.26,.36,vWave);
        col=mix(col,vec3(.93,.98,1.0),foam*.35);
        gl_FragColor=vec4(col,.88);
      }
    `
  })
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
  // Cute white captain cap with gold anchor badge!
  D(root,0xffffff,0,1.82,0,.38,.16)
  D(root,navy,0,1.72,.08,.36,.08)
  O(root,gold,0,1.82,.35,.07)
  return root
}

// =========================================================================
// WORLD A: SCULPTED 3D SYDNEY HARBOUR + OPERA HOUSE + BRIDGE + LIGHTHOUSE!
// =========================================================================
export function buildSydneyHarbourWorld(){
  const scene=new T.Scene()
  scene.background=new T.Color(0x09132b)
  scene.fog=new T.FogExp2(0x0c1936,.0095)

  const solids=[]
  const hooks=[]
  const buttons=[]
  const addSolid=(x,z,w,d,h,low=0,tag='')=>{
    const b=new T.Box3(new T.Vector3(x-w/2,low,z-d/2),new T.Vector3(x+w/2,h,z+d/2))
    b.tag=tag
    solids.push(b)
    return b
  }

  // Starry Southern Sky Dome & Crescent Moon
  const hemi=new T.HemisphereLight(0x8db4f5,0x273554,1.35)
  scene.add(hemi)
  const moonLight=new T.DirectionalLight(0xc2dcff,1.55)
  moonLight.position.set(22,36,-24)
  moonLight.castShadow=true
  moonLight.shadow.mapSize.set(2048,2048)
  Object.assign(moonLight.shadow.camera,{left:-42,right:42,top:42,bottom:-42,far:120})
  moonLight.shadow.normalBias=.035
  scene.add(moonLight)

  // Glowing 3D Stars & Moon high in sky
  const moonOrb=O(scene,glowMat(0xfff5cc),16,32,-52,3.4)
  moonOrb.castShadow=false
  O(scene,glowMat(0xffe6a3,.18),16,32,-52,6.2).castShadow=false
  for(let i=0;i<110;i++){
    const a=i*2.39996
    const r=36+((i*17)%34)
    const sy=12+((i*13)%26)
    O(scene,glowMat(i%3?0xfff6d6:0xaad6ff),cos(a)*r,sy,sin(a)*r-12,.14+(i%3)*.06).castShadow=false
  }

  // ===== ANIMATED GLSL NIGHT OCEAN (Dynamic 3-Tier Tide!) =====
  const oceanMat=makeOceanMaterial(0x0a2548,0x195e82,0xffe8a6)
  const oceanGeo=new T.PlaneGeometry(130,130,72,72)
  oceanGeo.rotateX(-PI/2)
  const ocean=new T.Mesh(oceanGeo,oceanMat)
  ocean.position.set(0,0.5,-6)
  scene.add(ocean)
  // Deep seabed underneath
  B(scene,0x1a3047,0,-.3,-6,130,.5,130,0).castShadow=false

  // ===== 1. DARLING HARBOUR WOODEN PIER (Spawn: x ∈ [-10,10], z ∈ [15,25], y=2.6) =====
  const pierWood=0x8d5b3e,plankCol=0xa86f4d,brass=0xe8b959
  B(scene,plankCol,0,2.35,20.0,21.0,.5,10.0,.12)
  addSolid(0,20.0,21.0,10.0,2.6,0,'pier')
  // Wooden pier support pilings
  for(const px of [-9.2,-4.6,0,4.6,9.2])for(const pz of [15.6,24.4]){
    D(scene,0x5e3b28,px,1.5,pz,.45,3.8)
    D(scene,brass,px,3.15,pz,.34,.25)
  }
  // Warm vintage harbour streetlamps along the pier
  for(const lx of [-8.2,8.2]){
    D(scene,0x252d3d,lx,4.6,23.6,.16,4.2)
    O(scene,glowMat(0xffe192),lx,6.8,23.6,.44).castShadow=false
    const pl=new T.PointLight(0xffcb78,34,16,1.5)
    pl.position.set(lx,6.5,23.2);scene.add(pl)
  }
  // Low-Tide wooden ramp stairs down from pier onto the seabed sandbar! (x=-4.2, z=15 -> 11)
  for(let i=0;i<5;i++){
    const sy=2.2-i*.34,sz=14.4-i*1.05
    B(scene,pierWood,-4.2,sy/2,sz,3.2,sy,1.1,.08)
    addSolid(-4.2,sz,3.2,1.1,sy,0,'pierStair')
  }
  // Captain Penguin 企企 on the pier
  const penguin=buildCaptainPenguin(scene,4.4,2.6,17.2)
  penguin.rotation.y=-.5

  // Harbour Crane on west end of pier (-7.8, 2.6, 16.5) — pulls up Boat Rudder Gear!
  const craneBase=G(scene,-7.8,2.6,16.5)
  B(craneBase,0xc93a44,0,1.4,0,1.8,2.8,1.8,.12)
  const craneBoom=G(craneBase,0,2.6,0)
  B(craneBoom,0xffbe42,0,1.6,-2.4,.55,.55,6.2,.08).rotation.x=.42
  const craneRope=D(craneBoom,0xfff3d4,0,1.4,-4.9,.06,3.2)
  const rudderCrate=G(craneBoom,0,-.2,-4.9)
  B(rudderCrate,0xb87644,0,0,0,1.4,1.2,1.4,.12)
  const rudderGear=new T.Mesh(new T.TorusGeometry(.42,.12,8,16),new T.MeshStandardMaterial({color:0xffd86b,emissive:0x8a5808}))
  rudderGear.position.set(0,.85,0)
  rudderCrate.add(rudderGear)
  addSolid(-7.8,16.5,2.0,2.0,5.5,2.6)

  // ===== 2. EXPOSED LOW-TIDE SANDBAR & SUNKEN CLAMSHELL (x=1, z=6.2, y=0.78) =====
  // Only dry & walkable when Beijing sets Low Tide (waterY = 0.5)!
  const sandCol=0xdcc196,reefCol=0x5c6d78
  O(scene,sandCol,1.0,.1,6.2,7.2,1.4,5.6)
  addSolid(1.0,6.2,11.0,8.2,.82,0,'sandbar')
  // Reef rocks & sunken anchor
  O(scene,reefCol,-3.2,.7,4.8,1.5,.9,1.3)
  O(scene,reefCol,5.6,.7,7.5,1.6,1.0,1.4)
  // Giant Clamshell Chest holding the Lighthouse Fresnel Lens! (2.6, 0.82, 5.4)
  const clamGroup=G(scene,2.6,.82,5.4)
  O(clamGroup,0xf0a6c0,0,.3,0,1.5,.45,1.35)
  const clamTop=G(clamGroup,0,.55,-.9)
  O(clamTop,0xf7bcd0,0,.22,.9,1.5,.48,1.35)
  const lensGem=G(clamGroup,0,.9,0)
  const lensMesh=new T.Mesh(new T.OctahedronGeometry(.52,0),new T.MeshStandardMaterial({color:0x9cf7ff,emissive:0x3ec4ff,emissiveIntensity:1.1,roughness:.1}))
  lensGem.add(lensMesh)
  O(lensGem,glowMat(0xb8f6ff,.35),0,0,0,.85).castShadow=false

  // ===== 3. SCULPTED 3D SYDNEY OPERA HOUSE HEADLAND (East: x=+22, z=-2) =====
  const opera=G(scene,22.0,0,-2.0)
  // Granite seawall podium (dock height y=2.5 reachable at Mid Tide!)
  B(opera,0x857d75,0,1.25,0,15.5,2.5,16.5,.24)
  addSolid(22.0,-2.0,15.5,16.5,2.52,0,'operaPodium')
  // Waterfront promenade steps (west side facing harbor)
  B(opera,0xb2a596,-7.6,1.4,2.0,2.8,2.8,5.6,.14)
  addSolid(14.4,0.0,2.8,5.6,2.82,0,'operaDock')
  // Grand opera stairs up to shell terrace (y=2.5 -> 4.6)
  for(let i=0;i<4;i++){
    const sy=2.5+(i+1)*.52
    B(opera,0xd9cdbe,-4.2+i*1.1,sy/2,0,1.3,sy,9.6,.06)
    addSolid(17.8+i*1.1,-2.0,1.3,9.6,sy,0,'operaStair')
  }
  B(opera,0xd9cdbe,2.2,2.3,0,9.5,4.6,13.5,.16)
  addSolid(24.2,-2.0,9.5,13.5,4.62,0,'operaDeck')

  // Iconic Sculpted White Curved Shell Vaults + Warm Amber Glass Foyers!
  const shellMat=new T.MeshStandardMaterial({color:0xfbf6ec,roughness:.28,metalness:.06})
  const glassMat=new T.MeshStandardMaterial({color:0xffca72,emissive:0xd98426,emissiveIntensity:.85,roughness:.2})
  const shellSpecs=[
    [2.0,4.6,-3.2,4.4,6.4,3.8,-.22],
    [1.6,4.6,-0.2,3.6,5.2,3.2,-.18],
    [1.4,4.6,2.4,2.8,4.0,2.6,-.14],
    [3.8,4.6,4.2,3.2,4.6,2.8,.2]
  ]
  for(const [sx,sy,sz,w,h,d,tilt] of shellSpecs){
    const sNode=G(opera,sx,sy,sz)
    const domeGeo=new T.SphereGeometry(1,24,18,0,PI,0,PI*.58)
    const shell=new T.Mesh(domeGeo,shellMat)
    shell.scale.set(w*.62,h,d*.68)
    shell.rotation.set(0,-PI/2,tilt)
    shell.castShadow=true;shell.receiveShadow=true
    sNode.add(shell)
    // Warm illuminated glass mouth facing harbour
    const glass=new T.Mesh(new T.PlaneGeometry(d*1.05,h*.62),glassMat)
    glass.position.set(-w*.36,h*.32,0)
    glass.rotation.y=-PI/2
    sNode.add(glass)
  }
  const operaLight=new T.PointLight(0xffcb78,48,24,1.4)
  operaLight.position.set(17.5,7.5,-2.0);scene.add(operaLight)

  // Collectible Warm Lighthouse Wick on Opera Promenade (18.6, 5.4, -2.0)
  const wickProp=G(scene,18.6,5.4,-2.0)
  D(wickProp,brass,0,-.32,0,.44,.25)
  O(wickProp,glowMat(0xffe178),0,.2,0,.32,.52,.32).castShadow=false
  O(wickProp,glowMat(0xffbe55,.32),0,.2,0,.78).castShadow=false

  // Hidden Sydney Harbour Postcard Polaroid tucked behind Opera Shells! (26.2, 5.5, 4.4)
  const operaPhoto=makePolaroid3D(scene,26.2,5.5,4.4,makePostcardTexture('harbour-sail'),-PI/2)

  // ===== 4. REAL 3D SYDNEY HARBOUR BRIDGE (North Horizon: z = -31) =====
  const bridge=G(scene,0,0,-31.0)
  const steel=new T.MeshStandardMaterial({color:0x60738e,roughness:.55,metalness:.35})
  const stone=new T.MeshStandardMaterial({color:0x9c8e7c,roughness:.85})
  // Roadway deck spanning x ∈ [-36, 36] at y = 9.8
  B(bridge,steel,0,9.8,0,72,.9,3.8,.1)
  // Twin iconic granite pylons at x = ±20
  for(const px of [-20,20]){
    B(bridge,stone,px,9.5,0,4.6,19.5,5.6,.22)
    B(bridge,0x7d7061,px,18.6,0,5.0,1.2,6.0,.14)
  }
  // Sculpted Upper & Lower Parabolic Steel Arch + Vertical Hangers!
  const segs=22
  for(let i=0;i<segs;i++){
    const t0=i/segs,t1=(i+1)/segs
    const x0=-19.5+t0*39,x1=-19.5+t1*39
    const y0=9.8+sin(t0*PI)*12.2,y1=9.8+sin(t1*PI)*12.2
    const len=hypot(x1-x0,y1-y0),ang=Math.atan2(y1-y0,x1-x0)
    // Upper arch chord
    const rib=B(bridge,steel,(x0+x1)/2,(y0+y1)/2,0,len+.15,.72,2.6,0)
    rib.rotation.z=ang;rib.castShadow=false
    // Lower inner arch chord
    const ly0=8.2+sin(t0*PI)*9.6,ly1=8.2+sin(t1*PI)*9.6
    const rib2=B(bridge,steel,(x0+x1)/2,(ly0+ly1)/2,0,len+.15,.48,2.2,0)
    rib2.rotation.z=Math.atan2(ly1-ly0,x1-x0);rib2.castShadow=false
    // Vertical suspension cables & warm deck lamps
    if(i>1&&i<segs-1){
      B(bridge,0x7f93b0,x0,(9.8+ly0)/2,1.1,.14,max(.4,ly0-9.8),.14,0).castShadow=false
      B(bridge,0x7f93b0,x0,(9.8+ly0)/2,-1.1,.14,max(.4,ly0-9.8),.14,0).castShadow=false
      if(i%2===0){
        O(bridge,glowMat(0xffdf88),x0,10.6,1.95,.22).castShadow=false
      }
    }
  }
  // Glowing Pacific Horizon Goal Arch right under the bridge center!
  const goalGate=new T.Mesh(
    new T.TorusGeometry(4.2,.24,10,36,PI),
    glowMat(0x7af4cf,.85)
  )
  goalGate.position.set(0,3.2,-30.5)
  scene.add(goalGate)

  // ===== 5. TOWERING 3D HORNBY LIGHTHOUSE CLIFF (NW: x=-22, z=-15) =====
  // Sandstone headland cliff (y=0 -> 5.0)
  D(scene,0x8c7763,-22.0,2.5,-15.0,8.2,5.0)
  addSolid(-22.0,-15.0,13.5,13.5,5.0,0,'lhCliff')
  // High-Tide Wooden Lighthouse Cliff Dock (-14.5, y=4.6, -12.5) — reachable by boat ONLY at High Tide!
  B(scene,plankCol,-14.5,4.4,-12.5,5.2,.5,5.4,.12)
  addSolid(-14.5,-12.5,5.2,5.4,4.68,0,'lhDock')

  // Iconic Red-and-White Vertical-Striped Hornby Lighthouse Tower!
  const lh=G(scene,-22.0,5.0,-15.0)
  const lhStripeTex=paint(c=>{
    for(let i=0;i<8;i++){
      c.fillStyle=i%2?'#d62839':'#fff7eb'
      c.fillRect(i*64,0,64,512)
    }
  })
  const tower=new T.Mesh(
    new T.CylinderGeometry(2.05,2.65,9.5,32),
    new T.MeshStandardMaterial({map:lhStripeTex,roughness:.6})
  )
  tower.position.y=4.75;tower.castShadow=true;tower.receiveShadow=true
  lh.add(tower)
  addSolid(-22.0,-15.0,4.2,4.2,14.5,5.0,'lhTower')

  // Climbable Spiral Wooden Staircase wrapping around the Lighthouse Tower (y=5.0 -> 14.5)!
  const steps=14
  for(let i=0;i<steps;i++){
    const a=.3+i*.46
    const r=3.35
    const sx=-22.0+cos(a)*r,sz=-15.0+sin(a)*r
    const sy=5.45+i*.66
    const stp=B(scene,plankCol,sx,sy-.18,sz,2.3,.36,2.3,.08)
    stp.rotation.y=-a
    addSolid(sx,sz,2.3,2.3,sy,sy-.45,'lhStair')
  }
  // Lighthouse Top Lantern Balcony (y = 14.6)
  D(lh,0x252d3e,0,9.6,0,3.8,.42)
  addSolid(-22.0,-15.0,7.2,7.2,14.8,14.3,'lhBalcony')
  // Glass Lantern Room & Red Dome Roof
  const lanternGlass=new T.Mesh(
    new T.CylinderGeometry(1.65,1.65,2.4,20),
    new T.MeshStandardMaterial({color:0xfff2c2,transparent:true,opacity:.38,roughness:.1})
  )
  lanternGlass.position.y=11.0;lh.add(lanternGlass)
  const domeRoof=new T.Mesh(new T.ConeGeometry(2.15,1.9,20),new T.MeshStandardMaterial({color:0xc81f38}))
  domeRoof.position.y=13.15;lh.add(domeRoof)

  // Rotating Lighthouse Lamp Core & Dramatic Volumetric 3D Light Beam!
  const beamPivot=G(lh,0,11.0,0)
  const beamCore=O(beamPivot,glowMat(0xffe68a),0,0,0,.62)
  beamCore.castShadow=false
  const beamGeo=new T.ConeGeometry(7.2,48,24,1,true)
  beamGeo.translate(0,-24,0)
  beamGeo.rotateX(PI/2)
  const beamCone=new T.Mesh(
    beamGeo,
    new T.MeshBasicMaterial({color:0xffe48c,transparent:true,opacity:.18,side:T.DoubleSide,depthWrite:false})
  )
  beamPivot.add(beamCone)
  beamPivot.visible=false
  const lhLight=new T.PointLight(0xffe084,0,42,1.2)
  lhLight.position.set(-22.0,16.0,-15.0);scene.add(lhLight)

  // Hidden Side Cliff Overlook Island for Button #2 (-27, y=9.5, -6)
  D(scene,0x8c7763,-27.0,4.75,-6.0,3.2,9.5)
  addSolid(-27.0,-6.0,5.8,5.8,9.52,0,'overlook')

  // ===== 6. SAILABLE 3D WOODEN SAILBOAT「红丝带号」(Mast forward at +Z bow, Captain Helm clear at -Z stern!) =====
  const boat=G(scene,-2.0,0.8,12.5)
  boat.rotation.y=PI
  // Hull & raised stern captain deck (local +Z = forward bow, local -Z = stern helm)
  B(boat,0x9e5f3c,0,.45,0,2.9,.95,5.6,.34)
  B(boat,0xc81f38,0,.78,0,3.0,.16,5.7,.05) // Crimson waterline trim!
  B(boat,0xd6a674,0,.85,-.15,2.4,.18,4.7,.08) // Main deck
  // Wooden stern helm steering wheel behind mast so Bubu stands cleanly with zero clipping!
  D(boat,0x6e4228,0,1.25,-.62,.14,.7)
  const helmWheel=new T.Mesh(new T.TorusGeometry(.44,.065,8,20),new T.MeshStandardMaterial({color:0xc98a4b}))
  helmWheel.position.set(0,1.58,-.68);helmWheel.rotation.x=-.35;boat.add(helmWheel)
  // Mast & Billowing Cream Sail cleanly positioned forward at local z = +1.05!
  D(boat,0x73442a,0,3.0,1.05,.12,4.5)
  const sail=makePanel(boat,0,3.35,1.22,2.25,2.75,c=>{
    c.fillStyle='#fff6e2';c.fillRect(0,0,512,512)
    c.strokeStyle='#c81f38';c.lineWidth=22;c.strokeRect(18,18,476,476)
    c.fillStyle='#c81f38';c.font='bold 160px sans-serif';c.textAlign='center'
    c.fillText('♥',256,285)
    c.fillStyle='#59342a';c.font='bold 48px sans-serif'
    c.fillText('红丝带号',256,395)
  },0,0)
  // Bow Lantern at true forward bow (+Z)
  O(boat,glowMat(0xffe188),0,1.4,2.65,.24).castShadow=false
  // Boat wake ring
  const boatWake=new T.Mesh(new T.TorusGeometry(2.35,.12,8,28),glowMat(0xcaf4ff,.5))
  boatWake.rotation.x=PI/2;boatWake.position.y=.12;boat.add(boatWake)

  // ===== 7. CHANNEL BUOY GATES & DYNAMIC FOG BANKS (Finale!) =====
  const buoyGates=[
    {id:0,x:4.5,z:-10.0,passed:false},
    {id:1,x:-3.5,z:-18.5,passed:false},
    {id:2,x:0.0,z:-27.5,passed:false}
  ].map(g=>{
    const node=G(scene,g.x,2.5,g.z)
    for(const s of [-1,1]){
      D(node,0xd62839,s*3.4,0,0,.45,1.8)
      O(node,glowMat(0x7af4cf),s*3.4,1.25,0,.38).castShadow=false
    }
    const arch=new T.Mesh(new T.TorusGeometry(3.4,.14,8,28,PI),glowMat(0xffe185,.78))
    arch.position.y=.8
    node.add(arch)
    node.visible=false
    return {...g,node,arch}
  })

  // Volumetric Sea Fog Banks hovering in front of the Harbour Bridge until Beijing Hairdryer blows them away!
  const fogBank=G(scene,0,4.5,-21.0)
  const fogMat=new T.MeshStandardMaterial({color:0xb8c8e2,transparent:true,opacity:.68,roughness:1})
  const fogPuffs=[]
  for(let i=0;i<14;i++){
    const fx=(i-6.5)*3.4,fz=sin(i*1.7)*3.6,fy=cos(i*2.1)*1.4
    const p=O(fogBank,fogMat,fx,fy,fz,3.4+(i%3)*.8,2.6,3.2)
    p.castShadow=false
    fogPuffs.push({mesh:p,bx:fx})
  }

  // ===== SYDNEY HARBOUR GRAPPLE HOOKS (Red Ribbon!) =====
  function addHook(id,x,y,z,kind,label,radius=9.5){
    const node=G(scene,x,y,z)
    O(node,glowMat(0xff6c82),0,0,0,.28).castShadow=false
    const ring=new T.Mesh(new T.TorusGeometry(.56,.08,8,24),glowMat(0xffd785,.95))
    node.add(ring)
    hooks.push({id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius})
  }
  addHook('crane-pull',-7.8,6.2,13.6,'crane','红丝带拉动码头起重机吊起船舵！',9.5)
  addHook('overlook-swing',-25.2,11.6,-9.5,'swing','红丝带荡向悬崖观景台',11.0)

  // ===== 3 HIDDEN RED-RIBBON BUTTONS IN SYDNEY HARBOUR =====
  const btnSpecs=[
    {id:0,x:-2.6,y:1.5,z:4.8,label:'低潮暗礁沉锚旁的红丝带纽扣'},
    {id:1,x:21.5,y:5.5,z:-5.2,label:'悉尼歌剧院贝壳阶梯上的红丝带纽扣'},
    {id:2,x:-27.0,y:10.4,z:-6.0,label:'灯塔观景悬崖上的红丝带纽扣'}
  ]
  for(const sp of btnSpecs){
    const mesh=makeButtonToken(scene,sp.x,sp.y,sp.z)
    buttons.push({...sp,baseY:sp.y,mesh,collected:false})
  }

  // Water height target by tideLevel (0=Low 0.5, 1=Mid 2.3, 2=High 4.4)
  const tideHeights=[.5,2.3,4.4]
  let waterY=.5
  let craneProg=0,clamProg=0

  return {
    scene,solids,hooks,buttons,
    ocean,boat,boatWake,penguin,clamTop,lensGem,wickProp,operaPhoto,
    beamPivot,lhLight,buoyGates,fogBank,fogMat,goalGate,rudderCrate,craneBoom,
    get waterY(){return waterY},
    update(t,dt,st){
      oceanMat.uniforms.uTime.value=t
      const targetY=tideHeights[st.tideLevel]??.5
      waterY=T.MathUtils.damp(waterY,targetY,3.2,dt)
      ocean.position.y=waterY

      // Crane lifts rudder gear crate cleanly onto the pier!
      if(st.cranePulled&&craneProg<1){
        craneProg=min(1,craneProg+dt*1.1)
        craneBoom.rotation.y=craneProg*1.15
        rudderCrate.position.y=-.2+craneProg*2.1
      }
      rudderCrate.visible=!st.hasRudder

      // Clamshell opens on sandbar
      if(st.clamOpen&&clamProg<1){
        clamProg=min(1,clamProg+dt*2.4)
        clamTop.rotation.x=-clamProg*1.35
      }
      lensGem.visible=!st.hasLens
      if(lensGem.visible){lensGem.rotation.y=t*2.4;lensGem.position.y=.9+sin(t*3)*.15}

      wickProp.visible=!st.hasWick
      if(wickProp.visible){wickProp.rotation.y=t*2;wickProp.position.y=5.4+sin(t*3.2)*.14}

      operaPhoto.visible=!st.photoOpera
      if(operaPhoto.visible)operaPhoto.rotation.y=-PI/2+sin(t*1.5)*.14

      // Lighthouse beam rotation!
      beamPivot.visible=st.lighthouseLit
      if(st.lighthouseLit){
        lhLight.intensity=T.MathUtils.damp(lhLight.intensity,135,4,dt)
        const targetAng=((st.beamAngle+66)*PI)/180
        beamPivot.rotation.y=T.MathUtils.damp(beamPivot.rotation.y,targetAng,5,dt)
      }

      // Fog banks blow aside dramatically when Beijing Hairdryer Trade Wind is active!
      const clear=st.tradeWindTimer>0||st.completed
      fogMat.opacity=T.MathUtils.damp(fogMat.opacity,clear?.06:.72,2.2,dt)
      fogPuffs.forEach((fp,i)=>{
        const shift=clear?(i<7?-26:26):0
        fp.mesh.position.x=T.MathUtils.damp(fp.mesh.position.x,fp.bx+shift+sin(t*.7+i)*1.2,2.0,dt)
      })
      fogBank.visible=fogMat.opacity>.08

      // Buoy gates activate once Lighthouse is aligned!
      for(const g of buoyGates){
        g.node.visible=st.lighthouseAligned&&!g.passed
        g.node.position.y=waterY+.2
        g.arch.scale.setScalar(1+.06*sin(t*4+g.id))
      }

      // Boat gently bobs on ocean surface
      boat.position.y=max(.82,waterY+.15)+sin(t*2.4)*.08
      boat.rotation.z=sin(t*1.9)*.045
      boatWake.visible=st.tideLevel>=1

      // Hooks & buttons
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
// WORLD B: BEIJING COZY TILED BATHROOM (Tide Faucets + Wet/Dry + Mirror!)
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

  // Warm Pastel Mint & Cream Tiled Floor + Walls (26 x 24)
  const tileTex=paint(c=>{
    c.fillStyle='#f6efe4';c.fillRect(0,0,512,512)
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      c.fillStyle=(i+j)%2?'#d9f0ea':'#f9f3e8'
      c.fillRect(i*64+3,j*64+3,58,58)
    }
  })
  tileTex.wrapS=tileTex.wrapT=T.RepeatWrapping;tileTex.repeat.set(4,4)
  const floor=B(scene,new T.MeshStandardMaterial({map:tileTex,roughness:.45}),0,-.12,0,26,.24,24,0)
  floor.castShadow=false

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
    B(wg,wallMat,0,y,-.2,w,h,.4,0).castShadow=false
  }

  // Soft Pink Bathmat at Spawn (2.5, 0.02, 6.2)
  B(scene,0xf59eb5,2.5,.04,6.2,6.4,.08,4.0,.04).castShadow=false

  // ===== 1. GIANT CLAWFOOT BATHTUB WITH DYNAMIC RESONANT TIDE WATER! (-6.2, 0, -2.5) =====
  const tubX=-6.2,tubZ=-2.5
  const porcelain=0xfffbf4,brass=0xebb956
  // Tub walls (outer rim top y = 3.2)
  B(scene,porcelain,tubX,1.6,tubZ-5.2,9.2,3.2,.8,.22) // North rim
  B(scene,porcelain,tubX,1.6,tubZ+5.2,9.2,3.2,.8,.22) // South rim
  B(scene,porcelain,tubX-4.4,1.6,tubZ,.8,3.2,11.2,.22) // West rim
  B(scene,porcelain,tubX+4.4,1.6,tubZ,.8,3.2,11.2,.22) // East rim
  addSolid(tubX,tubZ-5.2,9.2,.8,3.25)
  addSolid(tubX,tubZ+5.2,9.2,.8,3.25)
  addSolid(tubX-4.4,tubZ,.8,11.2,3.25)
  addSolid(tubX+4.4,tubZ,.8,11.2,3.25)
  // 2-step wooden bath stool outside east rim + 2-step porcelain bath stairs inside tub so even Wet & Heavy Mengmeng effortlessly hops in & out!
  B(scene,0xffcf88,0.55,.54,tubZ,1.4,1.08,3.0,.16)
  addSolid(0.55,tubZ,1.4,3.0,1.08)
  B(scene,0xffbd6b,-0.65,1.08,tubZ,1.5,2.16,3.0,.18)
  addSolid(-0.65,tubZ,1.5,3.0,2.16)
  B(scene,0xfff2dc,tubX+2.1,.52,tubZ,1.4,1.05,3.2,.16)
  addSolid(tubX+2.1,tubZ,1.4,3.2,1.05)
  B(scene,0xffe8c6,tubX+3.3,1.07,tubZ,1.4,2.15,3.2,.16)
  addSolid(tubX+3.3,tubZ,1.4,3.2,2.15)

  // Animated GLSL Warm Soapy Tub Water (height rises across 3 Tide Levels!)
  const tubWaterMat=makeOceanMaterial(0x3ba6c9,0x7ce6f0,0xffffff)
  const tubGeo=new T.PlaneGeometry(8.2,9.6,24,24)
  tubGeo.rotateX(-PI/2)
  const tubWater=new T.Mesh(tubGeo,tubWaterMat)
  tubWater.position.set(tubX,.9,tubZ)
  scene.add(tubWater)

  // Floating Giant Yellow Rubber Duck inside bathtub! (Rises with water to reach high Bubble Niche!)
  const duck=G(scene,tubX-1.5,1.2,tubZ-1.8)
  O(duck,0xffd738,0,.45,0,1.25,.85,1.45)
  O(duck,0xffd738,0,1.25,.85,.72,.68,.72)
  O(duck,0xff8224,0,1.18,1.52,.36,.2,.42)
  for(const s of [-1,1])O(duck,0x221b20,s*.32,1.38,1.36,.09)
  // High Tub Wall Niche for Button #4 (-11.4, y=5.3, -4.5)
  B(scene,0xfff3dc,-11.6,4.8,-4.5,2.2,.45,3.2,.1)
  addSolid(-11.6,-4.5,2.2,3.2,5.05,4.55,'tubNiche')

  // Glowing Brass Tide Faucets at north edge of bathtub (-6.2, 3.2, -7.8)
  const faucet=G(scene,tubX,3.2,tubZ-5.3)
  D(faucet,brass,0,.6,0,.32,1.2)
  B(faucet,brass,0,1.1,.65,.44,.38,1.4,.14)
  const hotKnob=D(faucet,0xf05868,-1.1,.35,0,.38,.3)
  const coldKnob=D(faucet,0x4bb5f0,1.1,.35,0,.38,.3)
  // Live Tide Status Plaque right above the faucets!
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
    tideCtx.fillStyle='#9cf4ff';tideCtx.font='bold 38px sans-serif'
    tideCtx.fillText('🌊 悉尼潮汐共振水阀',256,66)
    const names=['低潮 · 露出暗礁沙洲','中潮 · 浮起红丝带帆船','高潮 · 靠上灯塔悬崖码头']
    tideCtx.fillStyle='#ffe48c';tideCtx.font='bold 42px sans-serif'
    tideCtx.fillText(names[level],256,144)
    tideCtx.fillStyle=highUnlocked?'#8ff7bf':'#ffb4a8';tideCtx.font='bold 28px sans-serif'
    tideCtx.fillText(highUnlocked?'✓ 高压总阀已压下（三档全开）':'🔒 高潮需吸水变重压下黄铜总阀',256,210)
    tideTex.needsUpdate=true
  }
  updateTideSign(0,false)

  // ===== 2. WET-WEIGHT BRASS PRESSURE PLATE (4.2, 0, 1.2) & PUDDLE (1.6, 0, 1.2) =====
  // Splash puddle right near the tub to get wet easily!
  const puddle=D(scene,new T.MeshStandardMaterial({color:0x66d8f2,transparent:true,opacity:.68,roughness:.1}),1.4,.03,1.2,1.9,.05)
  puddle.castShadow=false
  // Heavy Brass Main Valve Plate (MUST be wet & heavy to depress!)
  const plateBase=D(scene,0x785636,5.2,.12,1.2,1.6,.24)
  const plateDisc=D(scene,brass,5.2,.38,1.2,1.35,.26)
  makePanel(scene,5.2,.53,1.2,1.5,1.5,c=>{
    c.clearRect(0,0,512,512)
    c.fillStyle='#245a7d';c.font='bold 180px sans-serif';c.textAlign='center'
    c.fillText('💧',256,260)
    c.fillStyle='#5c3114';c.font='bold 64px sans-serif'
    c.fillText('重压总阀',256,390)
  },0,-PI/2,true)

  // ===== 3. WALL-MOUNTED PINK HAIRDRYER (9.8, 0, -3.5) =====
  // Dries Mengmeng to become light & bouncy + sends Warm Pacific Trade Wind to Sydney!
  const dryer=G(scene,11.2,2.2,-3.5)
  B(dryer,0xff86ab,0,0,0,1.9,1.1,1.1,.34)
  B(dryer,0xffaec8,-1.15,0,0,.6,.85,.85,.12) // Nozzle pointing -X toward room center!
  B(dryer,0xff86ab,.2,-.95,0,.65,1.15,.65,.2)
  const dryerWind=Array.from({length:7},(_,i)=>{
    const w=B(scene,glowMat(0xffe6a6,.6),9.2-i*.9,2.1+(i%3-.5)*.45,-3.5+(i%2-.5)*.7,.8,.07,.07,0)
    w.visible=false;return w
  })
  // Laundry stool + Wall Shelf leading up to High Towel Rack (Button #3 — MUST BE DRY to jump!)
  B(scene,0x94d9ce,9.8,.8,3.6,2.4,1.6,2.4,.22)
  addSolid(9.8,3.6,2.4,2.4,1.62)
  B(scene,0xfff3dc,11.2,3.4,1.2,2.8,.4,3.4,.1)
  addSolid(11.2,1.2,2.8,3.4,3.62,3.2)
  B(scene,0xfff3dc,11.2,5.6,4.8,2.8,.4,3.8,.1)
  addSolid(11.2,4.8,2.8,3.8,5.82,5.4,'towelLoft')

  // ===== 4. VANITY CABINET + STEAMY MIRROR + LOW UNDER-CABINET CRAWL (3.8, 0, -10.2) =====
  // Raised vanity base (clearance = 1.15 so Plush Ball Mengmeng rolls underneath for Button #5!)
  B(scene,0xfff7ec,3.8,2.25,-10.2,7.2,2.1,2.8,.16)
  addSolid(3.8,-10.2,7.2,2.8,3.3,1.2,'vanity')
  // Side cabinet legs
  for(const lx of [.5,7.1]){
    B(scene,0xd9c7b2,lx,.6,-10.2,.5,1.2,2.4,0)
    addSolid(lx,-10.2,.5,2.4,1.2)
  }
  // Steamy Giant Mirror above vanity (3.8, 6.1, -11.65)
  B(scene,brass,3.8,6.1,-11.72,6.8,4.2,.18,.08)
  // Underneath clean mirror shows the Lighthouse Alignment Star Chart!
  makePanel(scene,3.8,6.1,-11.6,6.2,3.6,c=>{
    const g=c.createLinearGradient(0,0,0,512)
    g.addColorStop(0,'#172d52');g.addColorStop(1,'#3b6d96')
    c.fillStyle=g;c.fillRect(0,0,512,512)
    c.strokeStyle='#ffe28c';c.lineWidth=10;c.strokeRect(18,18,476,476)
    c.fillStyle='#ffe89c';c.textAlign='center'
    c.font='bold 48px sans-serif';c.fillText('★ 霍恩比灯塔领航图 ★',256,115)
    c.fillStyle='#9ef7ff';c.font='bold 92px monospace';c.fillText('240° ↗',256,265)
    c.fillStyle='#fff6df';c.font='bold 38px sans-serif';c.fillText('光束对准：海港大桥中央航道',256,385)
  })
  // Translucent Steam Curtain covering mirror until wiped with White Hoodie Strings!
  const steamLayer=new T.Mesh(
    new T.PlaneGeometry(6.2,3.6),
    new T.MeshBasicMaterial({color:0xeef7ff,transparent:true,opacity:.92})
  )
  steamLayer.position.set(3.8,6.1,-11.55)
  scene.add(steamLayer)

  // Hidden Beijing Bathroom Polaroid on high sunny frosted window ledge (11.2, 6.5, 4.8 -> put on south-west shelf!)
  const bathPhoto=makePolaroid3D(scene,-11.6,5.9,-4.5,makePostcardTexture('lighthouse-240'),PI/2)

  // Slippery Pink Bar of Soap Easter Egg (1.8, 0.16, 4.8)
  const soap=B(scene,0xff96b8,1.8,.16,4.8,1.2,.32,.75,.14)

  // ===== BEIJING BATHROOM GRAPPLE HOOKS (White Hoodie Strings!) =====
  function addHook(id,x,y,z,kind,label,radius=9.5){
    const node=G(scene,x,y,z)
    O(node,glowMat(0x9cf0ff),0,0,0,.26).castShadow=false
    const ring=new T.Mesh(new T.TorusGeometry(.52,.075,8,24),glowMat(0xfff1a8,.92))
    node.add(ring)
    hooks.push({id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius})
  }
  addHook('mirror-wipe',3.8,6.0,-10.8,'mirror','白帽绳拉毛巾擦净雾气大镜子',10.0)

  // ===== 3 HIDDEN RED-RIBBON BUTTONS IN BEIJING BATHROOM =====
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
      // Giant Rubber Duck rises smoothly with bathtub water!
      duck.position.y=curTubY-.12+sin(t*2.5)*.08
      duck.rotation.y=.4+sin(t*1.1)*.18

      // Pressure plate sinks down cleanly when unlocked!
      plateDisc.position.y=T.MathUtils.damp(plateDisc.position.y,st.highUnlocked?.18:.38,8,dt)

      // Steam wipes away cleanly!
      if(st.mirrorWiped){
        steamAlpha=T.MathUtils.damp(steamAlpha,0,5,dt)
        steamLayer.material.opacity=steamAlpha
        steamLayer.visible=steamAlpha>.02
        const mh=hooks.find(h=>h.id==='mirror-wipe')
        if(mh)mh.active=false
      }

      // Dryer wind ribbons animate when drying or sending Trade Wind!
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
