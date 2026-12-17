import * as T from 'three'
import {group as G,box as B,ball as O,disc as D} from './art.js'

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

// Smooth Gaussian Radial Glow Sprite Texture (NO hard-edged plastic spheres!)
let sharedGlowTex=null
function getSoftGlowTex(){
  if(sharedGlowTex)return sharedGlowTex
  const cv=document.createElement('canvas')
  cv.width=128;cv.height=128
  const c=cv.getContext('2d')
  const g=c.createRadialGradient(64,64,2,64,64,62)
  g.addColorStop(0,'rgba(255,255,255,0.95)')
  g.addColorStop(.28,'rgba(255,245,220,0.48)')
  g.addColorStop(.62,'rgba(255,230,190,0.12)')
  g.addColorStop(1,'rgba(255,220,170,0)')
  c.fillStyle=g;c.fillRect(0,0,128,128)
  sharedGlowTex=new T.CanvasTexture(cv)
  return sharedGlowTex
}
function makeGlowSprite(hex,size,opacity=.55){
  const mat=new T.SpriteMaterial({
    map:getSoftGlowTex(),color:hex,transparent:true,opacity,
    depthWrite:false,blending:T.AdditiveBlending
  })
  const sp=new T.Sprite(mat)
  sp.scale.set(size,size,1)
  return sp
}

// Soft Volumetric Light Shaft Shader (smooth Fresnel edge + smooth axial distance fade — ZERO sharp dome cutoff!)
export function createVolumetricBeamMat(hexColor,opacity,len){
  return new T.ShaderMaterial({
    transparent:true,
    depthWrite:false,
    side:T.DoubleSide,
    blending:T.AdditiveBlending,
    uniforms:{
      uColor:{value:new T.Color(hexColor)},
      uOpacity:{value:opacity},
      uLen:{value:len}
    },
    vertexShader:`
      varying float vAxial;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      uniform float uLen;
      void main(){
        vAxial=clamp(position.z/max(0.001,uLen),0.0,1.0);
        vec4 mv=modelViewMatrix*vec4(position,1.0);
        vViewPos=-mv.xyz;
        vNormalV=normalize(normalMatrix*normal);
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader:`
      varying float vAxial;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      uniform vec3 uColor;
      uniform float uOpacity;
      void main(){
        float fresnel=pow(abs(dot(normalize(vNormalV),normalize(vViewPos))),2.2);
        float axial=smoothstep(0.0,0.08,vAxial)*pow(max(0.0,1.0-vAxial),1.85);
        float a=fresnel*axial*uOpacity;
        if(a<0.002)discard;
        gl_FragColor=vec4(uColor,a);
      }
    `
  })
}

// 2D Ray distance against axis-aligned box (for real-time shadow-casting floor searchlight fan!)
function rayBoxDist(ox,oz,dx,dz,b,maxD){
  let tmin=0,tmax=maxD
  if(abs(dx)<1e-6){
    if(ox<b.minX||ox>b.maxX)return maxD
  }else{
    let t1=(b.minX-ox)/dx,t2=(b.maxX-ox)/dx
    if(t1>t2){const tmp=t1;t1=t2;t2=tmp}
    tmin=max(tmin,t1);tmax=min(tmax,t2)
    if(tmin>tmax)return maxD
  }
  if(abs(dz)<1e-6){
    if(oz<b.minZ||oz>b.maxZ)return maxD
  }else{
    let t1=(b.minZ-oz)/dz,t2=(b.maxZ-oz)/dz
    if(t1>t2){const tmp=t1;t1=t2;t2=tmp}
    tmin=max(tmin,t1);tmax=min(tmax,t2)
    if(tmin>tmax)return maxD
  }
  return tmin>0?tmin:maxD
}

function castFloorRay(ox,oz,dx,dz,occluders,carZones,maxD){
  let best=maxD
  // Perimeter garage walls (x = ±19.0, z = ±25.8)
  if(dx>1e-5)best=min(best,(19.0-ox)/dx)
  else if(dx<-1e-5)best=min(best,(-19.0-ox)/dx)
  if(dz>1e-5)best=min(best,(25.8-oz)/dz)
  else if(dz<-1e-5)best=min(best,(-25.8-oz)/dz)
  for(const oc of occluders){
    const d=rayBoxDist(ox,oz,dx,dz,oc,best)
    if(d<best)best=d
  }
  for(const cz of carZones){
    const d=rayBoxDist(ox,oz,dx,dz,cz,best)
    if(d<best)best=d
  }
  return max(.55,best)
}

function createShadowFloorFan(rays=48){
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
    transparent:true,
    depthWrite:false,
    side:T.DoubleSide,
    blending:T.AdditiveBlending,
    uniforms:{
      uColor:{value:new T.Color(0x9ceeff)},
      uOpacity:{value:.34}
    },
    vertexShader:`
      attribute float aDist;
      attribute float aSide;
      varying float vDist;
      varying float vSide;
      void main(){
        vDist=aDist;
        vSide=aSide;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }
    `,
    fragmentShader:`
      varying float vDist;
      varying float vSide;
      uniform vec3 uColor;
      uniform float uOpacity;
      void main(){
        float radial=smoothstep(0.0,0.06,vDist)*pow(max(0.0,1.0-vDist),1.15);
        float edge=smoothstep(1.0,0.72,abs(vSide));
        float a=radial*edge*uOpacity;
        if(a<0.002)discard;
        gl_FragColor=vec4(uColor,a);
      }
    `
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  return {mesh,mat,posArr,distArr,sideArr,rays}
}

// Giant Towering Parked SUV (Little Nightmares scale — real crawlable undercarriage tunnel!)
// Undercarriage chassis starts at y = 1.68 so crouched Bubu (h = 1.15) crawls cleanly underneath to hide & escape chases!
function makeGiantParkedCar(parent,x,z,colorHex,rotY=0){
  const root=G(parent,x,0,z)
  root.rotation.y=rotY
  const paintMat=new T.MeshStandardMaterial({color:colorHex,roughness:.36,metalness:.42})
  const darkMat=new T.MeshStandardMaterial({color:0x151a24,roughness:.85})
  const glassMat=new T.MeshStandardMaterial({color:0x1b2e42,roughness:.14,metalness:.55})
  const underMat=new T.MeshStandardMaterial({color:0x0b0f17,roughness:.95})

  // Raised SUV chassis & dark underside (leaves 1.65m crawl space beneath!)
  B(root,underMat,0,1.72,0,4.8,0.22,10.2,.08)
  B(root,paintMat,0,2.85,0,5.2,2.1,10.8,.45)
  B(root,paintMat,0,4.6,-.35,4.6,1.75,5.6,.42)
  B(root,glassMat,0,4.6,-.35,4.72,1.18,5.0,.22)

  // 4 Massive Rubber Tires (towering over tiny Bubu!)
  for(const sx of [-2.35,2.35]){
    for(const sz of [-3.35,3.35]){
      const wheel=new T.Mesh(new T.CylinderGeometry(1.42,1.42,.95,22),darkMat)
      wheel.rotation.z=PI/2;wheel.position.set(sx,1.42,sz)
      wheel.castShadow=wheel.receiveShadow=true
      root.add(wheel)
      const hub=new T.Mesh(new T.CylinderGeometry(.66,.66,1.0,16),new T.MeshStandardMaterial({color:0x7c8fa6,metalness:.55,roughness:.32}))
      hub.rotation.z=PI/2;hub.position.set(sx,1.42,sz);root.add(hub)
    }
  }
  // Glowing headlights & red tail lights
  const headLights=[]
  for(const sx of [-1.75,1.75]){
    const hl=O(root,glowMat(0xffe7a8,.78),sx,2.8,5.48,.4,.24,.15)
    hl.castShadow=false;headLights.push(hl)
    O(root,glowMat(0xd62436,.85),sx,2.8,-5.48,.4,.24,.15).castShadow=false
  }
  // Subtle warm-teal under-car indicator strips so player spots crawl tunnels naturally
  const shadowFloor=new T.Mesh(
    new T.PlaneGeometry(4.4,9.6),
    new T.MeshBasicMaterial({color:0x04070d,transparent:true,opacity:.68,depthWrite:false})
  )
  shadowFloor.rotation.x=-PI/2;shadowFloor.position.set(0,.03,0)
  root.add(shadowFloor)
  return {root,headLights}
}

// Articulated Little-Nightmares Beam Stalker:
// Tall trench-coat shadow figure with swinging legs, reaching shadow hands, detective hat,
// glowing alert eyes, and a true 15.5m sweeping volumetric searchlight cone matching exact detection geometry!
function buildBeamStalker(parent,waypoints,opts={}){
  const root=G(parent,waypoints[0].x,0,waypoints[0].z)
  const coatMat=new T.MeshStandardMaterial({color:0x0c121c,roughness:.9})
  const sleeveMat=new T.MeshStandardMaterial({color:0x101826,roughness:.88})
  const handMat=new T.MeshStandardMaterial({color:0x2b3648,roughness:.72})
  const paleMat=new T.MeshStandardMaterial({color:0x222c3d,roughness:.78})

  const torso=G(root,0,0,0)
  // Articulated striding legs
  const leftLeg=G(torso,-.48,1.55,0)
  B(leftLeg,coatMat,0,-.75,0,.38,1.55,.42,.08)
  const rightLeg=G(torso,.48,1.55,0)
  B(rightLeg,coatMat,0,-.75,0,.38,1.55,.42,.08)

  // Tall ominous trench-coat torso (5.7m total height!)
  const body=new T.Mesh(new T.ConeGeometry(1.25,4.1,14),coatMat)
  body.position.y=3.15;body.castShadow=true;torso.add(body)
  // High hunched collar
  D(torso,coatMat,0,4.85,0,.78,.42)

  // Head + Wide Detective Hat + Eerie Glowing Slit Eyes (light up bright when chasing!)
  const head=G(torso,0,5.28,0)
  O(head,paleMat,0,0,0,.58,.72,.58)
  D(head,coatMat,0,.42,0,1.42,.12) // Wide hat brim
  D(head,coatMat,0,.74,0,.64,.58)
  const eyeMat=new T.MeshBasicMaterial({color:0x86e8ff})
  const eyes=[]
  for(const sx of [-.2,.2]){
    const e=O(head,eyeMat,sx,.04,.52,.09,.055,.06)
    e.castShadow=false;eyes.push(e)
  }

  // Left Grabbing Arm (elongated creepy reaching arm during Chase & Grab!)
  const leftArm=G(torso,-1.0,4.35,.1)
  B(leftArm,sleeveMat,0,-1.0,0,.3,2.0,.32,.08)
  const leftHand=G(leftArm,0,-2.05,.08)
  O(leftHand,handMat,0,0,0,.22,.28,.18)
  for(let f=-1;f<=1;f++)B(leftHand,handMat,f*.09,-.24,.04,.055,.32,.055,.02)

  // Right Lantern Arm (holds blinding searchlight + reaches forward on grab!)
  const lampArm=G(torso,1.0,4.3,.15)
  B(lampArm,sleeveMat,0,-.85,.28,.3,1.85,.32,.08)
  const rightHand=G(lampArm,0,-1.65,.55)
  O(rightHand,handMat,0,0,0,.22,.26,.18)
  // Heavy iron searchlight lantern
  B(rightHand,0x222c3a,0,-.1,.45,.34,.34,.68,.06)
  const lampBulb=O(rightHand,glowMat(0xe8fbff,.98),0,-.1,.82,.26)
  lampBulb.castShadow=false

  // Sleek Soft Volumetric 3D Searchlight Shaft (Fresnel + Distance fade — ZERO hard plastic dome!)
  const coneLen=12.5,coneR=2.75
  const coneGeo=new T.ConeGeometry(coneR,coneLen,28,1,true)
  coneGeo.translate(0,-coneLen/2,0)
  coneGeo.rotateX(-PI/2)
  const coneMat=createVolumetricBeamMat(0xc8f4ff,.36,coneLen)
  const cone=new T.Mesh(coneGeo,coneMat)
  cone.position.set(0,-.1,.85)
  cone.rotation.x=.24
  rightHand.add(cone)

  // Real Shadow-Casting Spotlight illuminating the wet garage floor & crates ahead!
  const spot=new T.SpotLight(0xc2f0ff,155,21,.44,.62,1.25)
  spot.position.set(0,3.2,.9)
  spot.castShadow=true
  spot.shadow.mapSize.set(512,512)
  spot.shadow.bias=-.0015
  spot.shadow.camera.near=.8
  spot.shadow.camera.far=22
  const spotTarget=new T.Object3D()
  spotTarget.position.set(0,.15,12.5)
  root.add(spot,spotTarget)
  spot.target=spotTarget

  // Real-Time Raycast Shadow-Casting Floor Light Fan (physically stops at crates, pillars & cars!)
  const fan=createShadowFloorFan(48)
  fan.mesh.position.set(0,.05,0)
  root.add(fan.mesh)

  function updateBeamFan(occluders,carZones,lookYaw,maxDist=14.8,halfAngle=.38){
    const ox=root.position.x,oz=root.position.z
    const {posArr,distArr,sideArr,rays}=fan
    posArr[0]=0;posArr[1]=0;posArr[2]=.45
    distArr[0]=0;sideArr[0]=0
    let centerDist=maxDist
    for(let i=0;i<=rays;i++){
      const frac=i/rays
      const side=frac*2-1
      const localA=side*halfAngle
      const worldA=lookYaw+localA
      const hit=castFloorRay(ox,oz,sin(worldA),cos(worldA),occluders,carZones,maxDist)
      if(i===Math.floor(rays/2))centerDist=hit
      const k=(i+1)*3
      posArr[k]=sin(localA)*hit
      posArr[k+1]=0
      posArr[k+2]=cos(localA)*hit
      distArr[i+1]=hit/maxDist
      sideArr[i+1]=side
    }
    fan.mesh.geometry.attributes.position.needsUpdate=true
    fan.mesh.geometry.attributes.aDist.needsUpdate=true
    fan.mesh.geometry.attributes.aSide.needsUpdate=true
    // Also trim 3D volumetric shaft depth if facing right into a nearby wall/crate!
    cone.scale.z=clamp(centerDist/coneLen,.22,1)
  }

  return {
    root,torso,head,leftLeg,rightLeg,leftArm,lampArm,eyeMat,
    cone,coneMat,pool:fan.mesh,poolMat:fan.mat,spot,updateBeamFan,
    waypoints,wpIdx:0,
    homePos:waypoints[0].clone(),
    yaw:opts.startYaw??0,
    sweepPhase:opts.sweepPhase??0,
    baseSpeed:opts.speed??3.45,
    state:'patrol', // 'patrol' | 'suspicious' | 'chase' | 'search' | 'grab'
    targetPos:null,
    stateTimer:0,
    lostSightTimer:0,
    stepPhase:0,
    lastStepSign:1
  }
}

// Shadow Dustlings blocking dark shortcuts (banish with F warm flashlight!)
function buildShadowDustlings(parent,x,z,w=3.2){
  const root=G(parent,x,0,z)
  const black=new T.MeshStandardMaterial({color:0x080a10,roughness:.95})
  const critters=[]
  for(let i=0;i<5;i++){
    const dx=(i-2)*(w/4.5)
    const dz=(i%2===0?.35:-.35)
    const c=G(root,dx,.55,dz)
    O(c,black,0,0,0,.55,.52,.55)
    for(const s of [-1,1])O(c,glowMat(0xd4f6ff,.92),s*.17,.1,.46,.075).castShadow=false
    critters.push(c)
  }
  return {root,critters,pos:new T.Vector3(x,.6,z),hp:1,banished:false}
}

// Cozy Warm Amber Safe Night-Lamp (Soft Gaussian Glow Sprite — ZERO hard bubble circle!)
function buildSafeNightLamp(parent,x,y,z,idx){
  const root=G(parent,x,y,z)
  D(root,0x5a3e2e,0,.12,0,.55,.24)
  const bulbMat=new T.MeshStandardMaterial({color:0xffe9a6,emissive:0xffb848,emissiveIntensity:1.15,roughness:.25})
  O(root,bulbMat,0,.62,0,.34,.44,.34)
  const halo=makeGlowSprite(0xffcf70,2.35,.52)
  halo.position.set(0,.68,0)
  root.add(halo)
  // Gentle balanced intensity so Bubu's honey-brown fur stays crisp and rich!
  const light=new T.PointLight(0xffbe5c,12,11,1.4)
  light.position.set(0,1.25,0);root.add(light)
  return {id:idx,root,pos:new T.Vector3(x,y,z),light,halo,reached:false}
}

// Warm Golden Beijing Memory Echo Orb
function makeMemoryEcho(parent,x,y,z,id,speaker,line){
  const root=G(parent,x,y,z)
  O(root,glowMat(0xffdf85,.92),0,0,0,.34).castShadow=false
  const ring=new T.Mesh(new T.TorusGeometry(.55,.06,8,24),glowMat(0xff829c,.9))
  root.add(ring)
  return {id,root,ring,pos:new T.Vector3(x,y,z),baseY:y,speaker,line,collected:false}
}

export function buildNightmareGarageWorld(){
  const scene=new T.Scene()
  scene.background=new T.Color(0x08101c)
  scene.fog=new T.FogExp2(0x091322,.02)

  const solids=[]
  const occluders=[] // 2D cover boxes {minX,maxX,minZ,maxZ,h} that physically block Stalker vision rays!
  const carZones=[]  // Crawlable SUV undercarriages {minX,maxX,minZ,maxZ,label} where crouched Bubu is hidden & Stalkers cannot enter!

  const addSolid=(x,z,w,d,h,low=0,tag='',blocksSight=true)=>{
    const b=new T.Box3(new T.Vector3(x-w/2,low,z-d/2),new T.Vector3(x+w/2,h,z+d/2))
    b.tag=tag
    solids.push(b)
    if(blocksSight&&low<.5&&h>=1.5){
      occluders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,h})
    }
    return b
  }

  // ===== High-Contrast Little Nightmares Underground Garage Lighting (Deep Shadows + Crisp Warm Accents!) =====
  const hemi=new T.HemisphereLight(0x3a6a92,0x0c1320,.42)
  scene.add(hemi)
  const rimDir=new T.DirectionalLight(0x64a8cc,.30)
  rimDir.position.set(10,18,16)
  scene.add(rimDir)
  const lightningLight=new T.DirectionalLight(0xc2e6ff,0)
  lightningLight.position.set(-14,24,10)
  scene.add(lightningLight)

  // Flickering Overhead Cold Fluorescent Ceiling Tubes
  const tubes=[]
  const tubeCoords=[[-10,16],[10,14],[-9,2],[9,2],[-10,-10],[10,-10],[0,-21]]
  tubeCoords.forEach(([tx,tz],i)=>{
    const mat=new T.MeshBasicMaterial({color:0xaee6f2})
    B(scene,mat,tx,11.6,tz,4.4,.18,.35,0).castShadow=false
    const pt=new T.PointLight(0x78c4dc,18,18,1.5)
    pt.position.set(tx,10.8,tz);scene.add(pt)
    tubes.push({mat,pt,ph:i*1.9,flicker:i%2===0})
  })

  // ===== TIGHT WET CONCRETE GARAGE FLOOR & CEILING (38 x 54 — NO EMPTY EDGE EXPLOITS!) =====
  const floorTex=paintRect(512,512,c=>{
    c.fillStyle='#1b2330';c.fillRect(0,0,512,512)
    c.strokeStyle='rgba(195,212,232,0.22)';c.lineWidth=6
    c.strokeRect(24,24,464,464)
    c.fillStyle='rgba(75,125,155,0.18)'
    c.beginPath();c.ellipse(180,310,95,48,.3,0,PI*2);c.fill()
    c.beginPath();c.ellipse(360,150,70,32,-.2,0,PI*2);c.fill()
  })
  floorTex.wrapS=floorTex.wrapT=T.RepeatWrapping;floorTex.repeat.set(4,5)
  B(scene,new T.MeshStandardMaterial({map:floorTex,roughness:.26,metalness:.2}),0,-.25,0,40,.5,54,0).castShadow=false
  B(scene,0x101622,0,12.2,0,40,.6,54,0).castShadow=false

  // Perimeter concrete walls (x = ±19.2)
  const wallMat=new T.MeshStandardMaterial({color:0x1a2332,roughness:.88})
  B(scene,wallMat,-19.5,6,0,1.0,12.5,54,0)
  B(scene,wallMat,19.5,6,0,1.0,12.5,54,0)
  B(scene,wallMat,0,6,26.5,40,12.5,1.0,0)
  B(scene,wallMat,-12.0,6,-26.5,16,12.5,1.0,0)
  B(scene,wallMat,12.0,6,-26.5,16,12.5,1.0,0)
  B(scene,wallMat,0,9.8,-26.5,9.5,5.0,1.0,0)

  // Towering Hazard-Striped Concrete Pillars
  const stripeTex=paintRect(256,256,c=>{
    c.fillStyle='#2a3444';c.fillRect(0,0,256,256)
    c.fillStyle='#cca02e';c.fillRect(0,150,256,70)
    c.fillStyle='#14181f'
    for(let x=-64;x<320;x+=48){
      c.beginPath();c.moveTo(x,150);c.lineTo(x+24,150);c.lineTo(x+48,220);c.lineTo(x+24,220);c.fill()
    }
  })
  const pillarMat=new T.MeshStandardMaterial({map:stripeTex,roughness:.85})
  const pillarPos=[[-9.5,15.5],[9.5,15.5],[-9.5,1.5],[9.5,1.5],[-8.5,-11.5],[8.5,-11.5]]
  for(const [px,pz] of pillarPos){
    B(scene,pillarMat,px,6.0,pz,2.4,12.0,2.4,.08)
    addSolid(px,pz,2.4,2.4,12.0,0,'pillar',true)
  }

  // Concrete Jersey Barriers funneling Act 1 -> Act 2 through tense stealth choke points!
  const barrierMat=new T.MeshStandardMaterial({color:0x364152,roughness:.88})
  const addBarrier=(x,z,w,d)=>{
    B(scene,barrierMat,x,1.15,z,w,2.3,d,.12)
    B(scene,0xc99b2c,x,2.15,z,w+.04,.22,d+.04,.04)
    addSolid(x,z,w,d,2.3,0,'barrier',true)
  }
  // Mid-garage divider barriers at z = 1.5 (leaving central gate x ∈ [-5.6, 5.6] + West SUV crawl tunnel!)
  addBarrier(-16.2,1.5,5.6,1.1)
  addBarrier(-7.6,1.5,3.2,1.1)
  addBarrier(13.8,1.5,10.6,1.1)
  // Wing divider bollards so Fuse Wings feel tight & atmospheric!
  addBarrier(-8.5,-19.0,1.2,5.5)
  addBarrier(8.5,-19.0,1.2,5.5)

  // Wall Sign: B2 · SYDNEY CAR PARK
  const bayTex=paintRect(512,128,c=>{
    c.fillStyle='#131a24';c.fillRect(0,0,512,128)
    c.strokeStyle='#d4a63d';c.lineWidth=8;c.strokeRect(6,6,500,116)
    c.fillStyle='#e8be56';c.font='bold 42px monospace';c.textAlign='center'
    c.fillText('B2 · SYDNEY CAR PARK',256,58)
    c.fillStyle='#96b8d4';c.font='bold 24px sans-serif'
    c.fillText('悉尼海港地下车库 · 午夜禁行区',256,102)
  })
  const baySign=new T.Mesh(new T.PlaneGeometry(8.5,2.1),new T.MeshBasicMaterial({map:bayTex}))
  baySign.position.set(0,6.5,25.8);baySign.rotation.y=PI;scene.add(baySign)

  // ===== 4 GIANT PARKED SUVs WITH REAL CRAWLABLE UNDERCARRIAGES! =====
  // Helper registers elevated chassis (y >= 1.66) + 4 solid wheel blockers + crawlable stealth hide zone!
  function addCrawlableCar(x,z,colorHex,label){
    const car=makeGiantParkedCar(scene,x,z,colorHex,0)
    // Elevated chassis blocks standing Bubu (h=1.85), allows crouched Bubu (h=1.15) to crawl cleanly underneath!
    addSolid(x,z,5.1,10.6,6.0,1.66,'carChassis',false)
    // Solid wheels on the 4 corners (with wide 3.4m side & front-back crawl channels!)
    for(const sx of [-2.35,2.35]){
      for(const sz of [-3.35,3.35]){
        addSolid(x+sx,z+sz,1.05,2.4,2.6,0,'carWheel',true)
      }
    }
    // Also register chassis footprint as partial sight occluder when Bubu is on the far side
    carZones.push({minX:x-2.6,maxX:x+2.6,minZ:z-5.2,maxZ:z+5.2,label})
    return car
  }

  // Car 1 (South-West Act 1 Crawlable SUV — dive under here to dodge Stalker #1!)
  addCrawlableCar(-13.8,11.5,0x1c283e,'钻在黑车底盘阴影里（探照灯照不到！）')
  // Car 2 (South-East Act 1 Crawlable SUV — alternate stealth route!)
  addCrawlableCar(13.8,11.0,0x243648,'钻在银蓝 SUV 车底阴影里（探照灯照不到！）')
  // Car 3 (East Wing Red Alarm SUV — press E to blare alarm & lure Stalker #2 away, OR crawl underneath!)
  const alarmCar=addCrawlableCar(13.6,-7.5,0x732330,'钻在红车底盘阴影里（警报车底安全！）')
  // Car 4 (West Wing Crawlable SUV — sneaky bypass / chase escape near Fuse #1!)
  addCrawlableCar(-14.2,-7.8,0x21303f,'钻在西侧休旅车底阴影里（安全！）')

  // ===== REAL SOLID COVER PROPS (Crates, Giant Tires & Cardboard Boxes — Real Raycast Cover!) =====
  const coverConfigs=[
    {x:-3.6,z:16.2,kind:'crate'},
    {x:3.8,z:14.8,kind:'tire'},
    {x:-1.8,z:7.2,kind:'box'},
    {x:4.4,z:5.6,kind:'crate'},
    {x:-3.8,z:-5.2,kind:'tire'},
    {x:3.6,z:-9.6,kind:'crate'},
    {x:-3.6,z:-17.2,kind:'crate'},
    {x:3.8,z:-17.2,kind:'tire'}
  ]
  for(const cc of coverConfigs){
    if(cc.kind==='crate'){
      B(scene,0x2d6b36,cc.x,1.0,cc.z,2.3,2.0,2.1,.12)
      addSolid(cc.x,cc.z,2.3,2.1,2.0,0,'cover',true)
    }else if(cc.kind==='tire'){
      const t=new T.Mesh(new T.TorusGeometry(1.12,.5,12,24),new T.MeshStandardMaterial({color:0x171c24,roughness:.85}))
      t.position.set(cc.x,1.3,cc.z);t.rotation.y=.35;t.castShadow=true;scene.add(t)
      addSolid(cc.x,cc.z,2.2,1.65,2.3,0,'cover',true)
    }else{
      B(scene,0x856442,cc.x,.95,cc.z,2.1,1.9,2.1,.08)
      addSolid(cc.x,cc.z,2.1,2.1,1.9,0,'cover',true)
    }
  }

  // ===== 2 AGGRESSIVE WIDE-SWEEPING BEAM STALKERS (Cover Full Corridor Widths without spawn-camping Start Lamp!) =====
  const stalkers=[
    // Stalker #1 guards Act 1 lane (z = 8.8..4.6 — cleanly visible ahead of Start Safe Lamp at z = 22.8!)
    buildBeamStalker(scene,[
      new T.Vector3(7.2,0,8.8),
      new T.Vector3(-7.2,0,8.8),
      new T.Vector3(-6.2,0,4.6),
      new T.Vector3(6.2,0,4.6)
    ],{speed:3.3,startYaw:-PI/2,sweepPhase:0}),
    // Stalker #2 guards Act 2 Central Fuse Hallway (z = -14.2..-3.2, guards both West/East Fuse approaches!)
    buildBeamStalker(scene,[
      new T.Vector3(7.2,0,-3.2),
      new T.Vector3(-7.2,0,-3.2),
      new T.Vector3(-6.8,0,-14.2),
      new T.Vector3(6.8,0,-14.2)
    ],{speed:3.6,startYaw:-PI/2,sweepPhase:2.2})
  ]

  // ===== 2 CLUSTERS OF SHADOW DUSTLINGS (Block Narrow Fuse Alcoves -> Melt with F Flashlight!) =====
  const dustlings=[
    buildShadowDustlings(scene,-13.8,-13.2,3.4), // Guards West Fuse #1
    buildShadowDustlings(scene,13.8,-13.2,3.4)   // Guards East Fuse #2
  ]
  const dustBlockers=[
    addSolid(-13.8,-13.2,3.8,1.6,2.6,0,'dust',false),
    addSolid(13.8,-13.2,3.8,1.6,2.6,0,'dust',false)
  ]

  // ===== 3 COZY WARM AMBER SAFE NIGHT-LAMPS (Checkpoints & Fuse Banking Sanctuaries!) =====
  const safeLamps=[
    buildSafeNightLamp(scene,0,0,22.8,0),      // Start Sanctuary
    buildSafeNightLamp(scene,-13.2,0,3.8,1),   // Mid-West Sanctuary (tucked behind Act 1 barrier!)
    buildSafeNightLamp(scene,0,0,-19.8,2)      // North Exit Sanctuary (banks fuses before final escape!)
  ]

  // ===== THROWABLE EMPTY TIN CANS (Soft Glow Sprite!) =====
  const canSpecs=[[-1.6,17.8],[5.4,16.2],[-7.2,-6.0],[7.2,-6.0]]
  const cans=canSpecs.map(([cx,cz],i)=>{
    const node=G(scene,cx,.32,cz)
    D(node,i%2===0?0xd63649:0x3685d6,0,0,0,.26,.62)
    const sp=makeGlowSprite(0xffe796,1.15,.42);sp.position.set(0,.32,0);node.add(sp)
    return {id:i,node,pos:new T.Vector3(cx,.32,cz),picked:false}
  })

  // ===== 2 GLOWING GARAGE FUSES + BREAKER + EMERGENCY BEACON + RUSTED IRON EXIT SHUTTER =====
  function makeFuseProp(x,z,id){
    const node=G(scene,x,1.1,z)
    B(node,0xffd646,0,0,0,.95,.55,.38,.08)
    const sp=makeGlowSprite(0xffe680,2.2,.58);node.add(sp)
    const lt=new T.PointLight(0xffd65c,16,7,1.6);node.add(lt)
    return {id,node,pos:new T.Vector3(x,1.1,z),collected:false}
  }
  const fuses=[
    makeFuseProp(-14.6,-16.8,0), // West Far Corner Fuse #1
    makeFuseProp(14.6,-16.8,1)   // East Far Corner Fuse #2
  ]

  // Sparking Power Breaker Panel (-6.2, 0, -25.4)
  const breaker=G(scene,-6.2,0,-25.4)
  B(breaker,0x344254,0,2.2,0,2.2,2.8,.65,.1)
  const breakerLedMat=new T.MeshBasicMaterial({color:0xff4455})
  O(breaker,breakerLedMat,0,2.8,.38,.28).castShadow=false
  const breakerGlow=new T.PointLight(0xff4455,16,8,1.5);breakerGlow.position.set(0,2.8,.8);breaker.add(breakerGlow)

  // Flashing Red Emergency Escape Beacon above Exit Shutter (flashes wildly during 5.5s shutter cranking!)
  const alarmBeacon=new T.PointLight(0xff2b45,0,24,1.35)
  alarmBeacon.position.set(0,7.2,-24.2)
  scene.add(alarmBeacon)

  // Glowing Red EXIT -> SYDNEY HARBOUR Sign
  const exitTex=paintRect(512,128,c=>{
    c.fillStyle='#24090d';c.fillRect(0,0,512,128)
    c.strokeStyle='#ff4c65';c.lineWidth=8;c.strokeRect(6,6,500,116)
    c.fillStyle='#ff6b80';c.font='bold 44px monospace';c.textAlign='center'
    c.fillText('EXIT → SYDNEY HARBOUR',256,82)
  })
  const exitSign=new T.Mesh(new T.PlaneGeometry(7.2,1.65),new T.MeshBasicMaterial({map:exitTex}))
  exitSign.position.set(0,8.2,-25.8);scene.add(exitSign)

  // Heavy Rusted Corrugated Iron Exit Shutter (cranks up slowly over 5.5s!)
  const exitShutter=G(scene,0,3.6,-26.2)
  B(exitShutter,0x493d3b,0,0,0,8.6,7.2,.45,.06)
  for(let ry=-2.6;ry<=2.6;ry+=1.05)B(exitShutter,0x2d2424,0,ry,.25,8.4,.14,.08,0)
  const shutterBlocker=addSolid(0,-26.2,8.8,1.0,7.4,0,'exitShutter',false)

  // Misty Moonlight & Rain Seeping Under Rising Exit Shutter!
  const outsideGlow=new T.Mesh(new T.PlaneGeometry(9.0,7.5),new T.MeshBasicMaterial({color:0x366285}))
  outsideGlow.position.set(0,3.6,-27.2);scene.add(outsideGlow)

  // Dropped Mini Flashlight Prop (flies & tumbles across floor during Little Nightmares Grab cutscene!)
  const droppedTorch=G(scene,0,-10,0)
  B(droppedTorch,0x3a4352,0,0,0,.18,.18,.68,.04)
  O(droppedTorch,glowMat(0xffe796,1),0,0,.36,.13).castShadow=false
  const droppedTorchLight=new T.PointLight(0xffd87c,14,6,1.5)
  droppedTorchLight.position.set(0,.1,.5);droppedTorch.add(droppedTorchLight)
  droppedTorch.visible=false

  // ===== 4 WARM BEIJING MEMORY ECHO ORBS =====
  const memories=[
    makeMemoryEcho(scene,15.5,1.2,18.2,0,'meng','（遥远的暖光回声）萌萌：“布布，每次睡觉前我都会把你的红蝴蝶结理平整哦！”'),
    makeMemoryEcho(scene,-16.2,1.2,-21.5,1,'bro','（遥远的暖光回声）熊哥哥：“别怕黑，只要抱着自己的耳朵深呼吸，家一直在等你！”'),
    makeMemoryEcho(scene,16.2,1.2,-21.5,2,'meng','（遥远的暖光回声）萌萌：“奇怪，客厅电视怎么老是闪雪花？是不是布布在喊我们？”'),
    makeMemoryEcho(scene,-1.8,1.2,-23.5,3,'radio','（微弱电波杂音）滋滋……“……98.6……听得到吗……不要放弃……”')
  ]

  // ===== 3D DRIPPING CEILING RAIN LEAKS =====
  const rainCount=130
  const rainGeo=new T.BufferGeometry()
  const rainArr=new Float32Array(rainCount*6)
  const rainPos=[]
  for(let i=0;i<rainCount;i++){
    rainPos.push({x:(Math.random()-.5)*36,y:Math.random()*12,z:(Math.random()-.5)*48})
  }
  rainGeo.setAttribute('position',new T.BufferAttribute(rainArr,3))
  const rainLines=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0x7eb6d4,transparent:true,opacity:.32}))
  scene.add(rainLines)

  let shutterProg=0,lightningCd=7.5,lightningFlash=0,grindTimer=0

  return {
    scene,solids,occluders,carZones,stalkers,dustlings,dustBlockers,
    safeLamps,cans,fuses,alarmCar,breaker,exitShutter,shutterBlocker,
    droppedTorch,memories,
    get shutterProgress(){return shutterProg},
    resetShutter(){
      shutterProg=0
      exitShutter.position.y=3.6
      shutterBlocker.min.set(-4.4,0,-26.7)
      shutterBlocker.max.set(4.4,7.4,-25.7)
      breakerLedMat.color.set(0xff4455)
      breakerGlow.color.set(0xff4455)
      alarmBeacon.intensity=0
    },
    triggerAlarmVisual(){
      alarmCar.headLights.forEach(h=>h.material.color.set(0xff5268))
      setTimeout(()=>alarmCar.headLights.forEach(h=>h.material.color.set(0xffe7a8)),2600)
    },
    update(t,dt,st,onThunder,onShutterGrind){
      // Flickering fluorescent tubes
      tubes.forEach(tb=>{
        const fl=tb.flicker?(sin(t*19+tb.ph)*sin(t*7.3+tb.ph)>.78?.22:1):1
        tb.pt.intensity=18*fl
        tb.mat.color.setHex(fl<.5?0x3a5263:0xaee6f2)
      })

      // Distant lightning flash
      lightningCd-=dt
      if(lightningCd<=0){
        lightningCd=9+Math.random()*8
        lightningFlash=1.0
        onThunder?.()
      }
      if(lightningFlash>0){
        lightningFlash=max(0,lightningFlash-dt*3.2)
        lightningLight.intensity=lightningFlash*3.4
      }else{
        lightningLight.intensity=0
      }

      // Shadow Dustlings
      dustlings.forEach((d,idx)=>{
        d.root.visible=!d.banished
        if(!d.banished){
          d.root.scale.setScalar(max(.1,d.hp))
          d.critters.forEach((c,i)=>{
            c.position.y=.52+abs(sin(t*6+i))*.22
            c.rotation.y=sin(t*3+i)*.4
          })
        }else{
          dustBlockers[idx].min.set(999,999,999)
          dustBlockers[idx].max.set(999,999,999)
        }
      })

      // Safe Night-Lamps gentle warm breathing glow (balanced intensity + soft Gaussian sprite!)
      for(const sl of safeLamps){
        sl.light.intensity=(sl.reached?15:10)+sin(t*4+sl.id)*1.5
        const sc=(sl.reached?2.55:2.2)+sin(t*3.5+sl.id)*.18
        sl.halo.scale.set(sc,sc,1)
      }

      // Fuses & Memory Echoes
      for(const f of fuses){
        f.node.visible=!f.collected
        if(!f.collected){f.node.rotation.y=t*2.2;f.node.position.y=1.1+sin(t*3+f.id)*.16}
      }
      for(const m of memories){
        m.root.visible=!m.collected
        if(!m.collected){m.ring.rotation.y=t*2.4;m.root.position.y=m.baseY+sin(t*2.6+m.id)*.18}
      }
      for(const c of cans)c.node.visible=!c.picked

      // Heavy Iron Exit Shutter cranks up slowly over 5.5s with flashing emergency beacon!
      // At shutterProg >= 0.48 (~2.6s), bottom clearance reaches 1.55m -> crouched/sliding Bubu can dive under early!
      if(st.shutterOpen){
        breakerLedMat.color.set(0x52f2a8)
        breakerGlow.color.set(0x52f2a8)
        alarmBeacon.intensity=shutterProg<1?(sin(t*14)>0?55:6):16
        if(shutterProg<1){
          shutterProg=min(1,shutterProg+dt/5.5)
          const lift=shutterProg*3.15 // Max clearance 3.15m
          exitShutter.position.y=3.6+lift
          // Dynamic vertical bottom of shutter collider: allows crouching slide early at lift >= 1.35m!
          shutterBlocker.min.set(-4.4,lift,-26.7)
          shutterBlocker.max.set(4.4,7.4+lift,-25.7)
          grindTimer-=dt
          if(grindTimer<=0){grindTimer=.95;onShutterGrind?.()}
        }
      }else{
        alarmBeacon.intensity=0
      }

      // Falling rain streaks
      const posAttr=rainGeo.attributes.position
      for(let i=0;i<rainCount;i++){
        const rp=rainPos[i]
        rp.y-=18*dt
        if(rp.y<0){rp.y=11.8;rp.x=(Math.random()-.5)*36;rp.z=(Math.random()-.5)*48}
        const k=i*6
        rainArr[k]=rp.x;rainArr[k+1]=rp.y;rainArr[k+2]=rp.z
        rainArr[k+3]=rp.x;rainArr[k+4]=rp.y+.75;rainArr[k+5]=rp.z
      }
      posAttr.needsUpdate=true
    }
  }
}
