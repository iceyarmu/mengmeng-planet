import * as T from 'three'
import {group as G,box as B,ball as O,disc as D,fastBox as FB,fastDisc as FD,paint} from './art.js'
import {createZoneManager,createShadowFollower,createInstancedBatch} from './world-stream.js'
import bubuSydneyUrl from './bubu-sydney.jpg'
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

function makeButtonToken(parent,x,y,z){
  const root=G(parent,x,y,z)
  const ring=FD(root,new T.MeshStandardMaterial({color:0xd62442,emissive:0x660b1c,emissiveIntensity:.65,roughness:.35}),0,0,0,.44,.14)
  ring.rotation.x=PI/2
  const rim=new T.Mesh(new T.TorusGeometry(.42,.055,8,24),glowMat(0xffe194,.95))
  root.add(rim)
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
  const aura=O(root,glowMat(0xffdf8e,.25),0,0,0,1.05)
  aura.castShadow=false
  return root
}

function makeSeagull(parent){
  const root=G(parent)
  const white=0xfafcff,grey=0xb8c5d4,beak=0xffae34,dark=0x1e222a
  O(root,white,0,.38,0,.46,.38,.78)
  O(root,white,0,.78,.56,.32,.3,.34)
  const b=new T.Mesh(new T.ConeGeometry(.1,.42,8),new T.MeshStandardMaterial({color:beak}))
  b.rotation.x=PI/2
  b.position.set(0,.74,.96)
  root.add(b)
  for(const s of [-1,1]){
    O(root,dark,s*.16,.84,.76,.052)
    O(root,0xffffff,s*.16-.01,.86,.8,.018).castShadow=false
  }
  const wings=[]
  for(const s of [-1,1]){
    const w=G(root,s*.4,.48,0)
    B(w,grey,s*.55,0,0,1.15,.1,.58,.04)
    B(w,dark,s*1.05,0,-.06,.32,.09,.48,.03)
    wings.push(w)
  }
  const loot=G(root,0,.62,1.12)
  B(loot,0x49e8b8,0,0,0,.38,.22,.28,.05)
  O(loot,glowMat(0xffe88c),0,.14,0,.1).castShadow=false
  loot.visible=false
  return {root,wings,loot}
}

// Welcoming Captain Penguin 企企 preview waiting at the end of the 100m Sydney Pier!
function makePierPenguin(parent,x,y,z){
  const root=G(parent,x,y,z)
  O(root,0x1d2638,0,1.15,0,.85,1.15,.72)
  O(root,0xf7f9fc,0,1.12,.38,.58,.86,.42)
  O(root,0x1d2638,0,2.35,0,.58,.56,.56)
  const beak=new T.Mesh(new T.ConeGeometry(.16,.44,8),new T.MeshStandardMaterial({color:0xff9c24}))
  beak.rotation.x=PI/2;beak.position.set(0,2.24,.62);root.add(beak)
  for(const s of [-1,1]){
    O(root,0x0b0d14,s*.24,2.45,.46,.075)
    O(root,0xffffff,s*.24-.02,2.48,.52,.025).castShadow=false
    const flip=B(root,0x1d2638,s*.95,1.25,0,.22,1.0,.46,.08)
    flip.rotation.z=s*.32
  }
  FD(root,0xfffdf5,0,2.85,0,.44,.32)
  FD(root,0x192c54,0,2.68,0,.48,.1)
  B(root,0xd6a642,0,2.78,.42,.22,.1,.08,.02)
  for(const s of [-1,1])O(root,0xff9c24,s*.32,.14,.18,.28,.12,.42)
  return root
}

// =========================================================================
// WORLD A: SYDNEY NIGHT CAR INTERIOR + 115m HARBOURFRONT BOARDWALK + 560m MEGA-VISTA!
// =========================================================================
export function buildSydneyCarWorld(){
  const scene=new T.Scene()
  scene.background=new T.Color(0x0a1126)
  scene.fog=new T.FogExp2(0x0b142d,.0022)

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

  // Lighting + Smooth Scrolling Shadow Frustum following Bubu from Car Backseat -> 100m Pier!
  const hemi=new T.HemisphereLight(0x9ab8f2,0x2a2d42,1.38)
  scene.add(hemi)
  const moon=new T.DirectionalLight(0xaac8ff,1.4)
  moon.position.set(-22,36,-24)
  moon.castShadow=true
  moon.shadow.mapSize.set(2048,2048)
  moon.shadow.normalBias=.035
  scene.add(moon)
  const shadowFollower=createShadowFollower(moon,{halfSize:28,offset:new T.Vector3(-22,36,-24),near:2,far:120})

  const radioGlowLight=new T.PointLight(0xffcb78,0,26,1.35)
  radioGlowLight.position.set(0,6.0,-6.0);scene.add(radioGlowLight)
  const domeLight=new T.PointLight(0xffe2ad,38,26,1.45)
  domeLight.position.set(0,9.5,2.5);scene.add(domeLight)
  const trunkLight=new T.PointLight(0x7aa4e6,18,14,1.5)
  trunkLight.position.set(0,5.5,15.5);scene.add(trunkLight)

  // =========================================================================
  // PERMANENT 560m 3D SYDNEY HARBOURFRONT NIGHT MEGA-VISTA!
  // =========================================================================
  const vista=G(scene)
  const vistaWaterMat=new T.ShaderMaterial({
    transparent:true,
    uniforms:{uTime:{value:0}},
    vertexShader:`
      uniform float uTime;varying float vW;varying vec3 vP;
      void main(){
        vec3 p=position;
        float w=sin(p.x*.16+uTime*1.4)*.18+cos(p.z*.15-uTime*1.15)*.18;
        p.y+=w;vW=w;
        vec4 wp=modelMatrix*vec4(p,1.0);vP=wp.xyz;
        gl_Position=projectionMatrix*viewMatrix*wp;
      }
    `,
    fragmentShader:`
      uniform float uTime;varying float vW;varying vec3 vP;
      void main(){
        vec3 col=mix(vec3(.03,.09,.22),vec3(.08,.24,.42),smoothstep(-.22,.24,vW));
        float spark=pow(max(0.0,sin(vP.x*.65+uTime*2.0)*cos(vP.z*.72-uTime*1.6)),5.0);
        float cityRef=exp(-pow((vP.x-14.0)*.022,2.0))*smoothstep(-20.0,-160.0,vP.z);
        col+=vec3(1.0,.86,.56)*(spark*.32+cityRef*(.26+vW*.7));
        gl_FragColor=vec4(col,.94);
      }
    `
  })
  const vistaWaterGeo=new T.PlaneGeometry(560,460,80,72)
  vistaWaterGeo.rotateX(-PI/2)
  const vistaWater=new T.Mesh(vistaWaterGeo,vistaWaterMat)
  vistaWater.position.set(0,-1.8,-175)
  vista.add(vistaWater)

  // Starry Southern Cross Sky Dome & Crescent Moon (Instanced for 1 draw call!)
  O(vista,glowMat(0xfff5cc),-32,78,-220,7.5).castShadow=false
  O(vista,glowMat(0xaed2ff,.18),-32,78,-220,15.5).castShadow=false
  const starItems=[]
  for(let i=0;i<180;i++){
    const a=i*2.39996,r=140+((i*29)%140),sy=32+((i*17)%86)
    const s=.38+(i%3)*.18
    starItems.push({x:cos(a)*r,y:sy,z:sin(a)*r-110,sx:s,sy:s,sz:s})
  }
  vista.add(createInstancedBatch(new T.SphereGeometry(1,5,5),glowMat(0xfff5d8),starItems))

  // MONUMENTAL 165m 3D SYDNEY HARBOUR BRIDGE ON THE BAY HORIZON (Z = -195)!
  const extBridge=G(vista,0,0,-195)
  const brSteel=new T.MeshStandardMaterial({color:0x667fa3,roughness:.5,metalness:.38})
  const brStone=new T.MeshStandardMaterial({color:0xa3937e,roughness:.85})
  FB(extBridge,brSteel,0,22.0,0,175,1.8,7.6).castShadow=false
  for(const px of [-48,48]){
    FB(extBridge,brStone,px,22.5,0,10.5,46,12.5).castShadow=false
    FB(extBridge,0x827362,px,44.0,0,11.6,2.6,13.6).castShadow=false
    O(extBridge,glowMat(0xffe188),px,46.4,0,1.0).castShadow=false
  }
  const bRibs=[],bHangers=[],bLamps=[]
  const bSegs=26
  for(let i=0;i<bSegs;i++){
    const t0=i/bSegs,t1=(i+1)/bSegs
    const x0=-46+t0*92,x1=-46+t1*92
    const y0=22.0+sin(t0*PI)*28.5,y1=22.0+sin(t1*PI)*28.5
    const len=hypot(x1-x0,y1-y0),ang=Math.atan2(y1-y0,x1-x0)
    bRibs.push({x:(x0+x1)/2,y:(y0+y1)/2,z:0,rz:ang,sx:len+.4,sy:1.6,sz:5.0})
    const ly0=18.5+sin(t0*PI)*22.5,ly1=18.5+sin(t1*PI)*22.5
    bRibs.push({x:(x0+x1)/2,y:(ly0+ly1)/2,z:0,rz:Math.atan2(ly1-ly0,x1-x0),sx:len+.4,sy:1.05,sz:4.2})
    if(i>1&&i<bSegs-1){
      bHangers.push({x:x0,y:(22.0+ly0)/2,z:2.2,sx:.28,sy:max(.8,ly0-22.0),sz:.28})
      bHangers.push({x:x0,y:(22.0+ly0)/2,z:-2.2,sx:.28,sy:max(.8,ly0-22.0),sz:.28})
      if(i%2===0)bLamps.push({x:x0,y:23.6,z:4.1,sx:.55,sy:.55,sz:.55})
    }
  }
  extBridge.add(createInstancedBatch(new T.BoxGeometry(1,1,1),brSteel,bRibs))
  extBridge.add(createInstancedBatch(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0x88a2c4}),bHangers))
  extBridge.add(createInstancedBatch(new T.SphereGeometry(1,6,6),glowMat(0xffe188),bLamps))

  // SCULPTED 3D GLOWING SYDNEY OPERA HOUSE ON EAST COVE (x = +82, z = -126)!
  const extOpera=G(vista,82,-1.4,-126)
  FB(extOpera,0x91867b,0,2.2,0,34,4.4,28).castShadow=false
  const opShellMat=new T.MeshStandardMaterial({color:0xfdf7eb,emissive:0x664b2a,emissiveIntensity:.35,roughness:.28})
  const opGlassMat=glowMat(0xffcf7a,.92)
  for(const [sx,sz,w,h,d,tilt] of [[-5,-4,9.5,16.5,8.0,-.22],[2,1,8.0,13.5,6.8,-.18],[8,5,6.2,10.2,5.6,-.14],[11,-8,7.2,11.5,6.0,.18]]){
    const dom=new T.Mesh(new T.SphereGeometry(1,22,14,0,PI,0,PI*.58),opShellMat)
    dom.scale.set(w*.62,h,d*.68);dom.position.set(sx,4.4,sz);dom.rotation.set(0,-PI/2,tilt)
    extOpera.add(dom)
    const gl=new T.Mesh(new T.PlaneGeometry(d*1.0,h*.56),opGlassMat)
    gl.position.set(sx-w*.35,4.4+h*.3,sz);gl.rotation.y=-PI/2;extOpera.add(gl)
  }

  // ROTATING 3D LUNA PARK FERRIS WHEEL ON WEST BAY (x = -84, z = -114)!
  const ferris=G(vista,-84,22.0,-114)
  ferris.rotation.y=.48
  const wheelRing=G(ferris)
  wheelRing.add(new T.Mesh(new T.TorusGeometry(17,.52,8,36),glowMat(0xffd27a,.95)))
  wheelRing.add(new T.Mesh(new T.TorusGeometry(11.6,.3,6,28),glowMat(0x8aefff,.85)))
  for(let i=0;i<12;i++){
    const a=i*PI/6
    const spoke=FB(wheelRing,0x92a8cf,cos(a)*8.5,sin(a)*8.5,0,17,.24,.24)
    spoke.rotation.z=a;spoke.castShadow=false
    O(wheelRing,glowMat(i%2?0xff7da0:0xffe484),cos(a)*17,sin(a)*17,0,.92).castShadow=false
  }
  for(const s of [-1,1]){
    const leg=FB(ferris,0x3a486b,s*6.6,-12,-1.2,.95,26,.95)
    leg.rotation.z=s*.25;leg.castShadow=false
  }

  // INSTANCED GLOWING SYDNEY HARBOUR CBD SKYLINE + DISTANT HARBOUR FERRY!
  const cbdItems=[],cbdWins=[]
  for(let i=0;i<28;i++){
    const tx=-140+i*10.4,tz=-235-(i%4)*16,th=18+((i*13)%32),tw=5.6+(i%3)*1.6
    cbdItems.push({x:tx,y:th/2-2,z:tz,sx:tw,sy:th,sz:tw})
    for(let wy=3;wy<th-4;wy+=4.0){
      if((i+Math.floor(wy))%2===0)cbdWins.push({x:tx,y:wy,z:tz+tw*.52,sx:tw*.55,sy:.78,sz:.24})
    }
  }
  vista.add(createInstancedBatch(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0x1b2646,roughness:.9}),cbdItems))
  vista.add(createInstancedBatch(new T.BoxGeometry(1,1,1),glowMat(0xffdf94,.85),cbdWins))

  const ferry=G(vista,42,-.8,-145)
  FB(ferry,0x29695b,0,.9,0,4.2,1.8,14)
  FB(ferry,0xfff6e0,0,2.3,0,3.5,1.2,10)
  FB(ferry,glowMat(0xffe188,.95),0,2.4,0,3.7,.55,8.6)

  // Helper to register grapple hooks per zone
  function addZoneHook(parent,zoneHooks,id,x,y,z,kind,label,radius=8.8){
    const node=G(parent,x,y,z)
    O(node,glowMat(0xff6c82),0,0,0,.26).castShadow=false
    const ring=new T.Mesh(new T.TorusGeometry(.52,.075,8,24),glowMat(0xffd785,.92))
    node.add(ring)
    const hk={id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius}
    zoneHooks.push(hk)
    hooks.push(hk)
    return hk
  }

  // =========================================================================
  // ZONE 1: SYDNEY NIGHT CAR INTERIOR (1:1 Homage to Photo 1 + Trunk Secret Room!)
  // =========================================================================
  const z1Group=G(scene)
  const z1Solids=[],z1Hooks=[]
  const z1Solid=(x,z,w,d,h,low=0,tag='')=>{const b=makeBox(x,z,w,d,h,low,tag);z1Solids.push(b);return b}

  // Sculpted Exterior Car Hood (playable descent!), Headlights, A-Pillars & Mirrors!
  const carPaint=new T.MeshStandardMaterial({color:0x1b2742,roughness:.28,metalness:.55})
  B(z1Group,carPaint,0,4.6,-15.6,20.2,2.1,7.8,.65)
  z1Solid(0,-15.6,20.2,7.8,5.68,0,'carHood')
  for(const s of [-1,1]){
    O(z1Group,glowMat(0xfff1c4),s*7.6,4.4,-19.4,.95,.52,.35).castShadow=false
    O(z1Group,glowMat(0xffe39a,.24),s*7.6,4.4,-19.8,1.9,.9,.6).castShadow=false
    const pillar=B(z1Group,carPaint,s*10.1,7.8,-11.0,.62,5.6,.65,.18)
    pillar.rotation.x=-.24
    B(z1Group,carPaint,s*11.6,5.8,-8.8,1.8,1.0,1.2,.32)
  }
  B(z1Group,0x171a22,-3.2,5.68,-11.8,5.8,.16,.18,.04).rotation.z=.08
  B(z1Group,0x171a22,3.6,5.68,-11.8,5.8,.16,.18,.04).rotation.z=.08
  for(const s of [-1,1])B(z1Group,0x7f8ea8,s*9.4,10.95,1.5,.28,.32,19.5,.08)
  B(z1Group,carPaint,0,10.95,12.2,20.4,.42,1.6,.22)

  // Car Floor & Cabin Walls
  const charcoal=0x1e212b,trim=0x2c303e,leather=0x262934
  FB(z1Group,0x171922,0,-.15,0,21.4,.3,24.4).castShadow=false
  B(z1Group,0x1f222d,0,1.3,14.8,20.8,2.6,10.0,.12)
  z1Solid(0,14.8,20.8,10.0,2.6,0,'trunkFloor')

  B(z1Group,trim,10.5,3.2,0,.7,6.4,24,.1)
  B(z1Group,leather,9.9,3.5,3.0,1.0,.9,14.5,.24)
  z1Solid(10.5,0,.8,24,10.5)
  B(z1Group,trim,-10.5,2.6,0,.7,5.2,24,.1)
  B(z1Group,leather,-9.85,4.2,6.2,1.3,.7,6.6,.22)
  z1Solid(-9.85,6.2,1.3,6.6,4.55,3.8,'doorArmrest')
  z1Solid(-10.5,-5.5,.8,13,10.5)
  z1Solid(-10.5,11.0,.8,3.2,10.5)
  z1Solid(-10.5,6.3,.8,6.6,5.2)

  const windowGlass=new T.Mesh(
    new T.BoxGeometry(.18,4.6,6.4),
    new T.MeshStandardMaterial({color:0x88b8ff,transparent:true,opacity:.26,roughness:.08,metalness:.25})
  )
  windowGlass.position.set(-10.35,7.3,6.3)
  z1Group.add(windowGlass)
  const windowBlocker=z1Solid(-10.35,6.3,.6,6.6,10.5,5.1,'windowGlass')

  // Car Exterior Roof Deck + Exterior Window Steps & Climb-Back Harbor Crates!
  const roofDeck=B(z1Group,0x252b3d,0,10.55,1.5,21.2,.45,22.5,.2)
  roofDeck.castShadow=false
  B(z1Group,0x2f364c,-11.7,6.2,6.3,2.2,.45,5.2,.18)
  z1Solid(-11.7,6.3,2.2,5.2,6.42,5.9,'windowLedge')
  B(z1Group,0x2f364c,-11.6,8.4,8.2,2.0,.45,3.4,.18)
  z1Solid(-11.6,8.2,2.0,3.4,8.62,8.1,'roofStep')
  // Exterior wooden harbor crates letting Bubu climb effortlessly back into car / onto hood anytime!
  B(z1Group,0x9e6a44,-13.6,1.1,6.3,2.4,2.2,2.8,.12)
  z1Solid(-13.6,6.3,2.4,2.8,2.2,0,'harborCrate')
  B(z1Group,0xb57c52,-12.5,2.1,3.4,2.2,4.2,2.6,.12)
  z1Solid(-12.5,3.4,2.2,2.6,4.2,0,'harborCrate')
  B(z1Group,0x9e6a44,-5.5,1.1,-21.4,3.2,2.2,2.8,.12)
  z1Solid(-5.5,-21.4,3.2,2.8,2.2,0,'harborCrate')
  B(z1Group,0xb57c52,-2.2,1.9,-21.0,2.6,3.8,2.6,.12)
  z1Solid(-2.2,-21.0,2.6,2.6,3.8,0,'harborCrate')

  B(z1Group,trim,0,6.2,19.7,21.4,7.6,.6,0)
  z1Solid(0,19.7,21.4,.8,10.5)
  B(z1Group,charcoal,0,3.0,-12.0,21.4,6.0,.6,0)
  z1Solid(0,-12.0,21.4,.8,10.5)
  const domeLamp=O(z1Group,glowMat(0xffe8b0),0,10.15,2.5,.75,.18,.95)
  domeLamp.castShadow=false

  // Backseat (Photo 1 Homage!)
  const seatTex=paint(c=>{
    c.fillStyle='#1f222c';c.fillRect(0,0,512,512)
    c.fillStyle='#2f3444'
    for(let i=0;i<36;i++)for(let j=0;j<36;j++){
      if((i+j)%2===0)c.fillRect(i*14+3,j*14+3,4,4)
    }
  })
  seatTex.wrapS=seatTex.wrapT=T.RepeatWrapping;seatTex.repeat.set(3,2)
  const seatMat=new T.MeshStandardMaterial({map:seatTex,roughness:.9})
  B(z1Group,seatMat,0,2.45,7.4,19.4,1.1,5.4,.35)
  z1Solid(0,7.4,19.4,5.4,3.0,2.22,'backseat')
  B(z1Group,charcoal,-8.5,1.1,7.4,2.0,2.2,5.0,.1)
  B(z1Group,charcoal, 8.5,1.1,7.4,2.0,2.2,5.0,.1)
  z1Solid(-8.5,7.4,2.0,5.0,2.2)
  z1Solid( 8.5,7.4,2.0,5.0,2.2)
  B(z1Group,0x454a5c,-2.8,.8,3.6,2.8,1.6,2.2,.25)
  z1Solid(-2.8,3.6,2.8,2.2,1.6)
  B(z1Group,0x454a5c, 2.8,.8,3.6,2.8,1.6,2.2,.25)
  z1Solid( 2.8,3.6,2.8,2.2,1.6)

  B(z1Group,seatMat,-6.0,5.8,10.5,7.4,5.8,1.4,.4)
  B(z1Group,seatMat, 6.0,5.8,10.5,7.4,5.8,1.4,.4)
  z1Solid(-6.0,10.5,7.4,1.4,8.7,3.0)
  z1Solid( 6.0,10.5,7.4,1.4,8.7,3.0)
  B(z1Group,seatMat,0,7.6,10.5,4.8,2.2,1.4,.35)
  z1Solid(0,10.5,4.8,1.4,8.7,6.5)

  const trunkHatch=G(z1Group,0,3.0,10.5)
  B(trunkHatch,0x34394a,0,1.65,0,4.2,3.3,.9,.28)
  B(trunkHatch,0xc81f38,0,2.5,-.52,.55,.85,.14,.04)
  const trunkBlocker=z1Solid(0,10.5,4.4,1.3,6.4,3.0,'trunkHatch')

  // Photo 1 Iconic Props: Green Crate, Grey Blanket, Cream Cushion
  const crate=G(z1Group,-5.4,3.0,7.6)
  B(crate,0x439c44,0,1.15,0,3.5,2.3,3.2,.14)
  B(crate,0x2f7531,0,2.25,0,3.2,.2,2.9,.05)
  B(crate,0x632d69,.45,2.55,-.3,1.5,1.2,1.8,.08).rotation.z=-.18
  B(crate,0xd9dde6,-.75,2.45,.2,1.2,1.0,1.5,.08).rotation.z=.15
  B(crate,0xf07b32,.15,2.4,.85,1.2,.6,.7,.08)
  z1Solid(-5.4,7.6,3.5,3.2,5.3,3.0,'greenCrate')

  const blanket=G(z1Group,3.4,3.0,6.6)
  B(blanket,0x8b929e,0,.55,0,3.2,1.1,2.9,.42)
  B(blanket,0x9fa7b3,.25,.95,-.2,2.4,.55,2.1,.28)
  const blanketBox=z1Solid(3.4,6.6,3.2,2.9,4.1,3.0,'blanket')

  const sidePillow=G(z1Group,7.7,3.0,7.6)
  B(sidePillow,0xe9dcc8,0,.45,0,2.8,.9,3.5,.36)
  z1Solid(7.7,7.6,2.8,3.5,3.9,3.0,'sidePillow')

  // Trunk Secret Room Props
  B(z1Group,0x9e643e,5.2,3.8,15.6,4.2,2.4,3.4,.22)
  B(z1Group,0xd8a866,5.2,5.02,15.6,4.3,.14,3.5,.04)
  z1Solid(5.2,15.6,4.2,3.4,5.05,2.6,'suitcase')
  B(z1Group,0x49617a,1.2,3.3,15.6,2.2,1.4,2.2,.14)
  z1Solid(1.2,15.6,2.2,2.2,4.0,2.6,'toolbox')
  const tri=new T.Mesh(new T.ConeGeometry(1.1,1.8,3),new T.MeshStandardMaterial({color:0xe83b44,emissive:0x6e1018}))
  tri.position.set(-6.4,3.5,14.8);z1Group.add(tri)
  const fuseProp=G(z1Group,-4.0,3.25,17.2)
  B(fuseProp,0xffd23f,0,0,0,.9,.55,.35,.08)
  FB(fuseProp,0xdce4ee,-.25,-.38,0,.18,.35,.12)
  FB(fuseProp,0xdce4ee,.25,-.38,0,.18,.35,.12)
  O(fuseProp,glowMat(0xffe985,.32),0,0,0,.85).castShadow=false

  const sydneyPhoto=makePolaroid3D(z1Group,7.2,3.55,17.8,bubuSydneyUrl,-.45)

  // Front Cabin (RHD Australian Sedan!)
  B(z1Group,trim,0,1.6,-1.6,3.8,3.2,10.0,.24)
  B(z1Group,leather,0,3.35,.8,3.4,.5,4.2,.22)
  z1Solid(0,-1.6,3.8,10.0,3.5,0,'console')

  for(const sx of [-5.8,5.8]){
    B(z1Group,seatMat,sx,2.55,-2.8,4.6,.9,4.6,.34)
    z1Solid(sx,-2.8,4.6,4.6,3.0,2.22,'frontSeat')
    B(z1Group,seatMat,sx,5.1,-.35,4.5,4.6,1.1,.36)
    z1Solid(sx,-.35,4.5,1.1,7.4,2.8)
    B(z1Group,seatMat,sx,8.0,-.35,2.4,1.3,.9,.34)
    FB(z1Group,charcoal,sx-1.7,.95,-2.8,.45,1.9,.45)
    FB(z1Group,charcoal,sx+1.7,.95,-2.8,.45,1.9,.45)
  }

  B(z1Group,trim,0,2.7,-9.4,19.4,5.4,4.5,.28)
  B(z1Group,0x252938,0,5.48,-9.6,19.4,.28,4.6,.12)
  z1Solid(0,-9.4,19.4,4.5,5.6,0,'dashboard')
  B(z1Group,0x3c4256,2.8,4.25,-6.8,2.2,1.1,1.6,.18)
  z1Solid(2.8,-6.8,2.2,1.6,4.8,3.3,'dashStep')

  const wheelGroup=G(z1Group,5.6,6.15,-6.9)
  wheelGroup.rotation.x=-.42
  wheelGroup.add(new T.Mesh(new T.TorusGeometry(1.55,.22,12,32),new T.MeshStandardMaterial({color:0x1b1d24,roughness:.5})))
  B(wheelGroup,0x2c303d,0,0,0,2.9,.32,.22,.08)
  B(wheelGroup,0x2c303d,0,-.72,0,.36,1.4,.22,.08)
  const hornMat=new T.MeshStandardMaterial({color:0x394052,emissive:0xc96b20,emissiveIntensity:.35})
  const hornPad=FD(wheelGroup,hornMat,0,0,.08,.62,.28)
  hornPad.rotation.x=PI/2
  const hornRing=new T.Mesh(new T.TorusGeometry(1.2,.12,8,32),glowMat(0xffdf7a,0))
  hornRing.position.set(5.6,6.3,-6.9);hornRing.rotation.x=PI/2;z1Group.add(hornRing)

  const radioCanvas=document.createElement('canvas')
  radioCanvas.width=512;radioCanvas.height=256
  const radioCtx=radioCanvas.getContext('2d')
  const radioTex=new T.CanvasTexture(radioCanvas)
  radioTex.colorSpace=T.SRGBColorSpace
  const radioScreen=new T.Mesh(new T.PlaneGeometry(3.5,1.7),new T.MeshBasicMaterial({map:radioTex}))
  radioScreen.position.set(0,4.55,-7.12)
  z1Group.add(radioScreen)
  function updateCarRadioScreen(linked,powerOn,unlocked,flashing=false){
    radioCtx.fillStyle=flashing?'#fff0a8':linked?'#3d2b1c':'#101c24'
    radioCtx.fillRect(0,0,512,256)
    radioCtx.strokeStyle=linked?'#ffd57a':'#3b7a6b'
    radioCtx.lineWidth=10;radioCtx.strokeRect(8,8,496,240)
    radioCtx.textAlign='center'
    radioCtx.fillStyle=flashing?'#4d2210':linked?'#ffe39b':'#66c9a8'
    radioCtx.font='bold 46px monospace'
    if(flashing){
      radioCtx.fillText('★ 北京电波闪耀! ★',256,115)
      radioCtx.font='bold 34px sans-serif'
      radioCtx.fillText('快看这里，海鸥！',256,178)
    }else if(unlocked){
      radioCtx.fillText('SYDNEY ⇄ BEIJING',256,95)
      radioCtx.font='bold 36px sans-serif';radioCtx.fillStyle='#9effc9'
      radioCtx.fillText('✓ 安全锁已解除 · 车窗就绪',256,175)
    }else if(powerOn){
      radioCtx.fillText('FM 98.6 · 已通电',256,95)
      radioCtx.font='bold 34px sans-serif';radioCtx.fillStyle='#ffb88a'
      radioCtx.fillText('🔒 儿童安全锁 · 需 3 位码',256,175)
    }else if(linked){
      radioCtx.fillText('FM 98.6 · BEIJING',256,95)
      radioCtx.font='bold 32px sans-serif'
      radioCtx.fillText('♥ 已连线萌萌！需钥匙+保险丝',256,175)
    }else{
      radioCtx.fillText('FM ---.-  NO SIGNAL',256,105)
      radioCtx.font='bold 30px sans-serif'
      radioCtx.fillText('等待来自北京的电波…',256,175)
    }
    radioTex.needsUpdate=true
  }
  updateCarRadioScreen(false,false,false)

  const glovePivot=G(z1Group,-5.8,3.25,-7.12)
  B(glovePivot,0x343a4c,0,1.0,0,4.2,2.0,.24,.08)
  B(glovePivot,0xc81f38,0,1.65,.16,1.1,.28,.16,.05)
  const freqCard=G(z1Group,-5.8,3.9,-6.6)
  B(freqCard,0xfff3cf,0,0,0,1.3,.9,.08,.03)
  makePanel(freqCard,0,0,.05,1.15,.75,c=>{
    c.fillStyle='#fff4d2';c.fillRect(0,0,512,512)
    c.fillStyle='#c81f38';c.font='bold 95px monospace';c.textAlign='center'
    c.fillText('FM 98.6',256,230)
    c.fillStyle='#3b2d47';c.font='bold 56px sans-serif'
    c.fillText('BEIJING HOME',256,340)
  })
  freqCard.visible=false

  const mirror=G(z1Group,0,8.7,-8.6)
  B(mirror,0x1d202b,0,0,0,2.6,.7,.4,.12)
  const koala=G(mirror,0,-.95,0)
  O(koala,0x949ba8,0,0,0,.38,.36,.32)
  for(const s of [-1,1])O(koala,0x7e8592,s*.32,.14,0,.2,.2,.1)
  O(koala,0x252830,0,-.04,.3,.1,.14,.08)

  const visor=G(z1Group,5.6,8.2,-9.2)
  B(visor,0x494f63,0,0,0,4.2,.36,2.2,.1)
  z1Solid(5.6,-9.2,4.2,2.2,8.4,8.0,'visor')
  const carKey=G(z1Group,5.6,8.65,-9.2)
  B(carKey,0x262934,0,0,0,.7,.26,1.1,.08)
  B(carKey,0xffe078,0,0,.75,.28,.08,.85,.02)
  O(carKey,glowMat(0xffe785,.35),0,0,0,.95).castShadow=false

  const seagull=makeSeagull(scene)
  seagull.root.position.set(2.2,7.2,-12.6)
  seagull.root.rotation.y=PI

  addZoneHook(z1Group,z1Hooks,'glovebox',-5.8,4.9,-6.9,'glovebox','红丝带拉开手套箱',7.8)
  addZoneHook(z1Group,z1Hooks,'koala-swing',0,7.7,-8.6,'swing','红丝带勾住小考拉荡上遮阳板',10.2)
  const winHook=addZoneHook(z1Group,z1Hooks,'window-hook',-10.2,8.4,6.3,'swing','红丝带跃上悉尼车顶！',9.5)
  winHook.active=false
  const gullHook=addZoneHook(z1Group,z1Hooks,'gull-snatch',0,6.5,-7.8,'gull','红丝带夺回升窗开关！',10.5)
  gullHook.active=false

  // =========================================================================
  // ZONE 2: 95m SYDNEY HARBOURFRONT WHARF ESPLANADE & STARGAZING PIER (Z: -20 -> -114)!
  // (All ground surfaces sit flush at y = 0.0 so ZERO interference with car interior!)
  // =========================================================================
  const z2Group=G(scene)
  const z2Solids=[],z2Hooks=[]
  const z2Solid=(x,z,w,d,h,low=0,tag='')=>{const b=makeBox(x,z,w,d,h,low,tag);z2Solids.push(b);return b}

  // Harbourfront Stone Parking Apron surrounding the car (top y = 0.0, ocean below at y = -1.8!)
  B(z2Group,0x2b3246,0,-.9,-5.0,52.0,1.8,56.0,.18).castShadow=false
  // Separate Apron ground colliders OUTSIDE the car footprint (left, right, front, and rear!)
  z2Solid(-18.5,-5.0,15.6,56.0,0,-1.8,'wharf')
  z2Solid( 18.5,-5.0,15.6,56.0,0,-1.8,'wharf')
  z2Solid(0,-23.0,22.0,22.0,0,-1.8,'wharf')
  z2Solid(0, 21.5,22.0,4.0,0,-1.8,'wharf')

  // Waterfront Timber Guardrails framing the open pier gateway (x ∈ [-8, +8] stays WIDE OPEN!)
  for(const side of [-1,1]){
    FB(z2Group,0x855a44,side*17.0,1.35,-32.5,17.0,.24,.28)
    for(let i=0;i<4;i++)FB(z2Group,0x6e4a38,side*(9.5+i*5.0),.65,-32.5,.36,1.5,.36)
  }

  // Warm Glowing Sydney Wharf Streetlamps (Instanced poles + golden lantern globes!)
  const lampPoles=[],lampGlobes=[]
  const lampCoords=[
    [-19,-30],[19,-30],[-22,6],[22,6],
    [-6.6,-44],[6.6,-44],[-6.6,-60],[6.6,-60],
    [-6.6,-78],[6.6,-78],[-8.6,-96],[8.6,-96],[-8.6,-108],[8.6,-108]
  ]
  for(const [lx,lz] of lampCoords){
    lampPoles.push({x:lx,y:4.2,z:lz,sx:.32,sy:8.4,sz:.32})
    lampGlobes.push({x:lx,y:8.7,z:lz,sx:.62,sy:.62,sz:.62})
  }
  z2Group.add(createInstancedBatch(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0x252d3e,roughness:.5}),lampPoles))
  z2Group.add(createInstancedBatch(new T.SphereGeometry(1,8,6),glowMat(0xffe08e),lampGlobes))

  // PointLights bathing the 95m Boardwalk Pier in warm romantic Sydney harbour gold!
  for(const pz of [-36,-68,-102]){
    const pl=new T.PointLight(0xffd27a,52,38,1.35)
    pl.position.set(0,8.5,pz);z2Group.add(pl)
  }

  // 1) South Timber Boardwalk Promenade (z: -33 -> -66, w = 15.0, top y = 0.0)
  const plankCol=0x8d5b3e
  B(z2Group,plankCol,0,-.55,-49.5,15.0,1.1,33.0,.14)
  z2Solid(0,-49.5,15.0,33.0,0,-1.8,'pierWalk')
  // Decorative glowing Harbour Compass Rose inlaid on Boardwalk (-48)
  makePanel(z2Group,0,.04,-48.0,6.5,6.5,c=>{
    c.clearRect(0,0,512,512)
    c.strokeStyle='#ffe194';c.lineWidth=16
    c.beginPath();c.arc(256,256,220,0,PI*2);c.stroke()
    c.fillStyle='#ffe194';c.font='bold 72px serif';c.textAlign='center'
    c.fillText('N',256,95)
    c.fillStyle='#7cf4ff';c.font='bold 42px sans-serif'
    c.fillText('SYDNEY → BEIJING',256,272)
  },0,-PI/2,true)

  // 2) Scenic Harbour Water Gap (z: -66 -> -72) with Red-Ribbon Swing Arch + Safe East Side Plank Bridge!
  // Archway carrying the Red-Ribbon Swing Hook (0, 6.2, -69.0)
  for(const sx of [-7.0,7.0])FB(z2Group,0x5e3b28,sx,4.0,-69.0,.55,8.0,.55)
  FB(z2Group,0x5e3b28,0,7.9,-69.0,14.6,.55,.55)
  addZoneHook(z2Group,z2Hooks,'pier-swing',0,6.2,-69.0,'pierSwing','红丝带荡越海湾栈桥缺口！',14.0)
  // Always-walkable safe timber plank bridge along the east side (x = +5.4, z: -65 -> -73)
  B(z2Group,0xa8714d,5.4,-.18,-69.0,3.6,.36,8.2,.06)
  z2Solid(5.4,-69.0,3.6,8.2,0,-1.2,'pierBridge')

  // 3) North Stargazing Pier & 20m Octagonal Departure Plaza (z: -72 -> -112, top y = 0.0)!
  B(z2Group,plankCol,0,-.55,-83.0,15.0,1.1,22.0,.14)
  z2Solid(0,-83.0,15.0,22.0,0,-1.8,'pierWalk')
  B(z2Group,0xa06b49,0,-.55,-102.5,21.0,1.1,21.0,.18)
  z2Solid(0,-102.5,21.0,21.0,0,-1.8,'pierPlaza')

  // Moored Little Bobbing Sydney Harbour Skiffs beside the Pier!
  const skiffs=[]
  for(const [sx,sz,ry] of [[-13.5,-46,.2],[13.8,-58,-.3],[-14.2,-86,.15]]){
    const sk=G(z2Group,sx,-1.5,sz);sk.rotation.y=ry
    B(sk,0xb84c5c,0,.4,0,2.4,.85,5.2,.24)
    B(sk,0xfff3d8,0,.68,0,1.9,.2,4.4,.06)
    skiffs.push(sk)
  }

  // Grand Glowing Departure Archway & Captain Penguin 企企 at the Tip of the 100m Sydney Pier (z = -104.5)!
  const departArch=new T.Mesh(new T.TorusGeometry(6.8,.36,10,36,PI),glowMat(0xffe188,.92))
  departArch.position.set(0,.4,-104.5);z2Group.add(departArch)
  const departInner=new T.Mesh(new T.TorusGeometry(6.1,.16,8,32,PI),glowMat(0x7af4ff,.85))
  departInner.position.set(0,.4,-104.5);z2Group.add(departInner)
  makePanel(z2Group,0,7.8,-104.5,8.4,1.9,c=>{
    c.fillStyle='#19284d';c.fillRect(0,0,512,128)
    c.strokeStyle='#ffe188';c.lineWidth=8;c.strokeRect(6,6,500,116)
    c.fillStyle='#ffe89c';c.font='bold 38px sans-serif';c.textAlign='center'
    c.fillText('⛵ 悉尼港启航栈桥 · 前往北京',256,56)
    c.fillStyle='#9cf4ff';c.font='bold 24px sans-serif'
    c.fillText('穿过星光拱门开启第二章《灯塔大航海》！',256,102)
  })
  const pierPenguin=makePierPenguin(z2Group,5.4,0,-102.0)
  pierPenguin.rotation.y=-.5

  // ===== 3 HIDDEN RED-RIBBON BUTTONS IN SYDNEY CAR (Exact classic locations preserved!) =====
  const btnSpecs=[
    {id:0,x:3.4,y:4.65,z:6.6,hidden:true,label:'灰毯子褶皱里的红丝带纽扣'},
    {id:1,x:-7.8,y:.85,z:-5.8,hidden:false,label:'前排脚坑暗格里的红丝带纽扣'},
    {id:2,x:5.2,y:5.85,z:15.6,hidden:false,label:'后备箱行李顶上的红丝带纽扣'}
  ]
  for(const sp of btnSpecs){
    const mesh=makeButtonToken(z1Group,sp.x,sp.y,sp.z)
    mesh.visible=!sp.hidden
    buttons.push({...sp,baseY:sp.y,mesh,collected:false})
  }

  // ===== REGISTER 2 STREAMING ZONES =====
  stream.register({
    id:'car',label:'悉尼深夜车厢与车顶',
    zMin:-24,zMax:26,group:z1Group,solids:z1Solids,hooks:z1Hooks,alwaysVisible:true
  })
  stream.register({
    id:'boardwalk',label:'悉尼夜港 100m 星光海滨栈桥',
    zMin:-118,zMax:26,group:z2Group,solids:z2Solids,hooks:z2Hooks,alwaysVisible:true
  })

  let gloveProgress=0,trunkProgress=0,windowProgress=0,hornPulse=0

  return {
    scene,stream,shadowFollower,
    solids:allSolids,hooks,buttons,
    trunkHatch,trunkBlocker,windowGlass,windowBlocker,
    glovePivot,freqCard,fuseProp,sydneyPhoto,carKey,visor,koala,
    blanket,blanketBox,seagull,hornPad,hornRing,radioGlowLight,domeLight,
    departArch,pierPenguin,
    updateCarRadioScreen,
    triggerHornVisual(){hornPulse=1},
    update(t,dt,st,focusPos){
      const focus=focusPos||new T.Vector3(0,3,6)
      stream.updateFocus(focus,t,dt,st,{wideView:true})
      shadowFollower.update(focus,dt)

      vistaWaterMat.uniforms.uTime.value=t
      wheelRing.rotation.z=t*.22
      ferry.position.x=-120+((t*6.5)%240)
      ferry.position.y=-1.2+sin(t*2.0)*.12
      skiffs.forEach((sk,i)=>{sk.position.y=-1.45+sin(t*2.2+i)*.1;sk.rotation.z=sin(t*1.6+i)*.05})
      departArch.scale.setScalar(1+.03*sin(t*3.2))

      koala.rotation.z=sin(t*1.9)*.18
      if(st.gloveOpen&&gloveProgress<1){
        gloveProgress=min(1,gloveProgress+dt*2.4)
        glovePivot.rotation.x=gloveProgress*1.45
      }
      freqCard.visible=st.gloveOpen&&!st.foundFreq
      if(freqCard.visible)freqCard.position.y=3.9+sin(t*3)*.12

      if(st.trunkOpen&&trunkProgress<1){
        trunkProgress=min(1,trunkProgress+dt*2.2)
        trunkHatch.rotation.x=-trunkProgress*1.48
        trunkBlocker.min.set(999,999,999);trunkBlocker.max.set(999,999,999)
      }
      fuseProp.visible=!st.hasFuse
      if(fuseProp.visible){fuseProp.rotation.y=t*2;fuseProp.position.y=3.3+sin(t*3.2)*.14}

      carKey.visible=!st.hasKey
      if(st.visorDropped&&carKey.visible){
        carKey.position.lerp(new T.Vector3(4.2,5.9,-8.2),1-Math.exp(-6*dt))
        visor.rotation.x=T.MathUtils.damp(visor.rotation.x,1.15,7,dt)
      }
      if(carKey.visible)carKey.rotation.y=t*2.4

      sydneyPhoto.visible=!st.photoSydney
      if(sydneyPhoto.visible)sydneyPhoto.rotation.y=-.45+sin(t*1.6)*.14

      const targetGlow=st.radioFlashing?115:st.radioLinked?68:0
      radioGlowLight.intensity=T.MathUtils.damp(radioGlowLight.intensity,targetGlow,5,dt)
      if(st.radioLinked){
        scene.background.lerp(new T.Color(0x111a36),dt*2)
      }

      if(st.windowOpen&&windowProgress<1){
        windowProgress=min(1,windowProgress+dt*.85)
        windowGlass.position.y=7.3-windowProgress*4.9
        if(windowProgress>.7){
          windowBlocker.min.set(999,999,999);windowBlocker.max.set(999,999,999)
          winHook.active=true
        }
      }

      if(hornPulse>0){
        hornPulse=max(0,hornPulse-dt*2.2)
        hornRing.scale.setScalar(1+(1-hornPulse)*3.2)
        hornRing.material.opacity=hornPulse*.85
      }

      seagull.wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*(.22+.45*sin(t*(st.gullActive?14:4))))
      if(st.gullDefeated){
        seagull.loot.visible=false
        seagull.root.position.lerp(new T.Vector3(-14,16,-24),1-Math.exp(-2*dt))
        gullHook.active=false
      }else if(st.gullActive){
        seagull.loot.visible=true
        if(st.gullStunned>0){
          seagull.root.position.lerp(new T.Vector3(0,6.3,-7.6),1-Math.exp(-8*dt))
          seagull.root.rotation.y+=dt*8
          gullHook.active=true
          gullHook.pos.copy(seagull.root.position)
          gullHook.node.position.copy(gullHook.pos)
        }else{
          const gx=sin(t*1.65)*5.8
          const gz=-7.6+cos(t*1.1)*2.4
          const gy=st.radioFlashing?6.4:8.1+sin(t*3.2)*.45
          seagull.root.position.lerp(new T.Vector3(gx,gy,gz),1-Math.exp(-5*dt))
          seagull.root.rotation.y=Math.atan2(cos(t*1.65),-sin(t*1.1))
          gullHook.active=false
        }
      }else{
        seagull.root.position.set(2.2+sin(t*.9)*1.4,7.2+sin(t*2)*.25,-12.4)
        seagull.root.rotation.y=0
      }

      for(const h of hooks){
        h.node.visible=h.active
        if(h.active)h.ring.rotation.y=t*2.4
      }
      for(const bt of buttons){
        bt.mesh.visible=!bt.hidden&&!bt.collected
        if(bt.mesh.visible){
          bt.mesh.rotation.y=t*2.5
          bt.mesh.position.y=bt.baseY+sin(t*3+bt.id)*.16
        }
      }
    }
  }
}

// =========================================================================
// WORLD B: BEIJING MIDNIGHT LIVING ROOM (Intact Cozy Causal Room!)
// =========================================================================
export function buildBeijingRoomWorld(){
  const scene=new T.Scene()
  scene.background=new T.Color(0x1d1c36)
  scene.fog=new T.FogExp2(0x1f1e38,.012)

  const solids=[]
  const hooks=[]
  const buttons=[]
  const addSolid=(x,z,w,d,h,low=0,tag='')=>{
    const b=new T.Box3(new T.Vector3(x-w/2,low,z-d/2),new T.Vector3(x+w/2,h,z+d/2))
    b.tag=tag
    solids.push(b)
    return b
  }

  scene.add(new T.HemisphereLight(0xcddaff,0xffcba8,1.25))
  const lamp=new T.PointLight(0xffbe74,110,24,1.45)
  lamp.position.set(-9.0,6.5,-8.0);scene.add(lamp)
  const roomMoon=new T.DirectionalLight(0x9ec4ff,1.25)
  roomMoon.position.set(14,18,-2)
  roomMoon.castShadow=true;roomMoon.shadow.mapSize.set(2048,2048)
  Object.assign(roomMoon.shadow.camera,{left:-18,right:18,top:18,bottom:-18,far:55})
  scene.add(roomMoon)

  for(let i=0;i<24;i++){
    FB(scene,[0x95604e,0xa36b56,0x8d5949][i%3],0,-.12,i-11.5,28,.24,.98).castShadow=false
  }
  const wDefs=[[0,6.5,-12,28,13,0],[0,6.5,12,28,13,PI],[-14,6.5,0,24,13,PI/2],[14,6.5,0,24,13,-PI/2]]
  for(const [x,y,z,w,h,ry] of wDefs){
    const wg=G(scene,x,0,z);wg.rotation.y=ry
    FB(wg,0x3f476e,0,y,-.2,w,h,.4).castShadow=false
    FB(wg,0x2f4e75,0,1.6,.04,w,3.2,.14).castShadow=false
    FB(wg,0xc49a74,0,3.25,.1,w,.22,.22).castShadow=false
  }

  const rug=makePanel(scene,0,.02,1.2,16,11.5,c=>{
    c.fillStyle='#a84854';c.fillRect(0,0,512,512)
    c.strokeStyle='#f5c47c';c.lineWidth=14;c.strokeRect(24,24,464,464)
    c.strokeStyle='#e88a74';c.lineWidth=6;c.strokeRect(52,52,408,408)
  },0,-PI/2)
  rug.mesh.receiveShadow=true

  // 1. Bouncy Sofa + Under-Sofa Crawl Tunnel
  const sofa=G(scene,0,0,-8.6)
  for(const sx of [-5.2,5.2])for(const sz of [-1.8,1.8]){
    B(sofa,0x8f563d,sx,.65,sz,.55,1.3,.55)
    addSolid(sx,sz-8.6,.55,.55,1.3)
  }
  B(sofa,0x27576e,0,1.65,0,11.6,.8,4.6,.3)
  const sofaCushion=B(sofa,0x4ea09e,0,2.45,.25,11.0,1.0,4.1,.42)
  B(sofa,0x3c848c,0,3.9,-1.7,11.2,3.4,1.3,.52)
  addSolid(0,-8.6,11.6,4.6,2.95,1.25,'sofa')
  addSolid(0,-10.3,11.2,1.3,5.6,2.95)
  B(scene,0xf2b563,-6.8,.75,-6.4,2.4,1.5,2.2,.28)
  addSolid(-6.8,-6.4,2.4,2.2,1.5)

  const koalaClue=G(scene,0,.55,-8.8)
  O(koalaClue,0x9aa4b5,0,0,0,.44,.42,.36)
  O(koalaClue,glowMat(0xffe788,.35),0,0,0,.8).castShadow=false

  // 2. Tall Bookshelf + Moonlight UV Clue
  const shelf=G(scene,-12.1,0,-4.2)
  shelf.rotation.y=PI/2
  B(shelf,0x945b42,0,3.4,0,7.8,6.8,2.2,.14)
  for(let k=0;k<3;k++){
    B(shelf,0xdba06b,0,.8+k*2.1,.15,7.4,.28,2.1,.05)
    for(let i=0;i<9;i++){
      B(shelf,[0xe0685e,0x52b2a8,0xffc057,0x7d92e0][i%4],-3.0+i*.74,1.55+k*2.1,.15,.54,1.25,1.5,.04)
    }
  }
  addSolid(-12.1,-4.2,2.2,7.8,6.8,0,'bookshelf')

  const uvClue=makePanel(scene,-10.85,2.35,-4.2,2.2,1.7,c=>{
    c.clearRect(0,0,512,512)
    c.fillStyle='rgba(128,238,255,0.22)';c.fillRect(24,24,464,464)
    c.strokeStyle='#96f4ff';c.lineWidth=14;c.strokeRect(32,32,448,448)
    c.fillStyle='#dffbff';c.textAlign='center'
    c.font='bold 78px sans-serif';c.fillText('月 · 2',256,230)
    c.font='bold 42px sans-serif';c.fillText('SYDNEY PLATE',256,345)
  },PI/2,0,true)
  uvClue.mesh.visible=false

  const beijingPhoto=makePolaroid3D(scene,-12.1,7.65,-2.0,makePostcardTexture('sydney-radio'),PI/2)

  // 3. Pullable Curtain Window + Moonlight Beam
  const win=G(scene,13.65,5.6,-2.5)
  win.rotation.y=-PI/2
  makePanel(win,0,0,0,9.5,6.8,c=>{
    const g=c.createLinearGradient(0,0,0,512)
    g.addColorStop(0,'#0e153d');g.addColorStop(1,'#4d66b5')
    c.fillStyle=g;c.fillRect(0,0,512,512)
    c.fillStyle='#fff4cc';c.beginPath();c.arc(260,150,58,0,PI*2);c.fill()
    c.fillStyle='#fff';for(let i=0;i<70;i++)c.fillRect((i*71)%512,(i*i*53)%320,3,3)
  })
  for(const fx of [-4.75,0,4.75])FB(win,0xfff0d0,fx,0,.16,.24,6.9,.22).castShadow=false
  for(const fy of [-3.4,0,3.4])FB(win,0xfff0d0,0,fy,.16,9.6,.24,fy<0?1.1:.22).castShadow=false
  addSolid(12.9,-2.5,1.8,9.4,2.25,0,'windowSill')
  B(scene,0xfff0d0,12.9,1.12,-2.5,1.8,2.24,9.4,.12)

  const curtainL=B(scene,0x55568f,13.1,4.8,-4.8,.5,8.2,4.7,.18)
  const curtainR=B(scene,0x55568f,13.1,4.8,-.2,.5,8.2,4.7,.18)
  const moonBeam=new T.Mesh(
    new T.CylinderGeometry(1.1,2.9,24,16,1,true),
    new T.MeshBasicMaterial({color:0xb8e6ff,transparent:true,opacity:.14,side:T.DoubleSide,depthWrite:false})
  )
  moonBeam.position.set(1.5,3.8,-3.3);moonBeam.rotation.z=PI/2-.16;moonBeam.visible=false
  scene.add(moonBeam)

  // 4. Standing Fan + Coffee Table Flyers
  B(scene,0xdba06b,0,2.0,1.2,6.4,.42,3.8,.16)
  addSolid(0,1.2,6.4,3.8,2.22,1.8,'coffeeTable')
  for(const lx of [-2.7,2.7])for(const lz of [-.2,2.6]){
    B(scene,0x8f563d,lx,.9,lz,.38,1.8,.38)
    addSolid(lx,lz,.38,.38,1.8)
  }
  const receipt=makePanel(scene,0,2.24,1.2,2.0,1.5,c=>{
    c.fillStyle='#fff6dc';c.fillRect(0,0,512,512)
    c.strokeStyle='#d6844b';c.lineWidth=12;c.strokeRect(18,18,476,476)
    c.fillStyle='#3c2a3e';c.textAlign='center'
    c.font='bold 42px sans-serif';c.fillText('SYDNEY CAR RENTAL',256,120)
    c.fillStyle='#d43850';c.font='bold 115px sans-serif';c.fillText('风 · 9',256,285)
    c.fillStyle='#635068';c.font='bold 36px sans-serif';c.fillText('LOCK CODE #2',256,395)
  },0,-PI/2)

  const flyers=Array.from({length:5},(_,i)=>{
    const f=B(scene,[0xfff4d8,0xffcfd9,0xc7ebff,0xffe4a8,0xd9f5c4][i],(i%2-.5)*.45,2.28+i*.05,1.2+(i-2)*.14,2.4,.045,1.75,.01)
    f.rotation.y=(i-2)*.22
    f.userData={home:f.position.clone(),blown:new T.Vector3(5.8+i*.9,.08,1.2+(i-2)*1.3)}
    return f
  })

  const fanGroup=G(scene,-6.6,0,1.2)
  FD(fanGroup,0x499a9e,0,.18,0,1.0,.36)
  FD(fanGroup,0xdce4ee,0,1.55,0,.15,2.7)
  const fanHead=G(fanGroup,0,2.95,0);fanHead.rotation.y=PI/2
  fanHead.add(new T.Mesh(new T.TorusGeometry(1.1,.08,10,28),new T.MeshStandardMaterial({color:0xdce4ee})))
  const fanBlades=G(fanHead)
  for(let i=0;i<4;i++){
    const bl=B(fanBlades,0x67d4ce,0,0,0,.36,1.85,.08,.03)
    bl.rotation.z=i*PI/4
  }
  addSolid(-6.6,1.2,2.0,2.0,3.8)
  const windStreaks=Array.from({length:8},(_,i)=>{
    const m=FB(scene,glowMat(0xd6f6ff,.55),-4.5+i*1.2,2.6+(i%3-.5)*.4,1.2+(i%2-.5)*.9,1.1,.05,.05)
    m.visible=false;return m
  })

  // 5. Beijing Vintage TV & Radio Console
  const tv=G(scene,0,0,10.2);tv.rotation.y=PI
  B(tv,0x8f563d,0,1.25,0,12.5,2.5,2.4,.16)
  addSolid(0,10.2,12.5,2.4,2.52)
  B(tv,0x342942,0,4.7,0,7.4,4.4,1.5,.22)
  addSolid(0,10.2,7.4,1.5,7.0,2.52)
  const tvCanvas=document.createElement('canvas')
  tvCanvas.width=512;tvCanvas.height=256
  const tvCtx=tvCanvas.getContext('2d')
  const tvTex=new T.CanvasTexture(tvCanvas)
  tvTex.colorSpace=T.SRGBColorSpace
  const tvScreen=new T.Mesh(new T.PlaneGeometry(6.3,3.5),new T.MeshBasicMaterial({map:tvTex}))
  tvScreen.position.set(0,4.7,.8);tv.add(tvScreen)

  function updateBeijingTv(antennaFixed,radioLinked,flashing=false){
    tvCtx.fillStyle=flashing?'#ffe68c':radioLinked?'#332445':'#181c2c'
    tvCtx.fillRect(0,0,512,256);tvCtx.textAlign='center'
    if(flashing){
      tvCtx.fillStyle='#3d1c2e';tvCtx.font='bold 52px sans-serif'
      tvCtx.fillText('★ 正在向悉尼闪光! ★',256,145)
    }else if(radioLinked){
      tvCtx.fillStyle='#ffe394';tvCtx.font='bold 42px monospace'
      tvCtx.fillText('FM 98.6 · 悉尼连线中',256,105)
      tvCtx.fillStyle='#9cf4d8';tvCtx.font='bold 34px sans-serif'
      tvCtx.fillText('♥ 听见布布的声音啦！',256,178)
    }else if(antennaFixed){
      tvCtx.fillStyle='#96dfff';tvCtx.font='bold 40px sans-serif'
      tvCtx.fillText('天线已拉直！',256,108)
      tvCtx.font='bold 32px sans-serif'
      tvCtx.fillText('按 E 打开调频旋钮对准频道',256,174)
    }else{
      for(let i=0;i<90;i++){
        tvCtx.fillStyle=i%2?'#525870':'#2b3042'
        tvCtx.fillRect((i*73)%512,(i*41)%256,36,6)
      }
      tvCtx.fillStyle='#ffd294';tvCtx.font='bold 36px sans-serif'
      tvCtx.fillText('📡 信号微弱 · 天线歪了',256,140)
    }
    tvTex.needsUpdate=true
  }
  updateBeijingTv(false,false)

  const antenna=G(scene,0,6.9,10.2)
  B(antenna,0xdce4ee,-.5,.95,0,.1,2.2,.1,.02)
  B(antenna,0xdce4ee,.5,.95,0,.1,2.2,.1,.02)
  O(antenna,0xff627d,-.95,1.95,0,.18)
  O(antenna,0xff627d,.95,1.95,0,.18)
  antenna.rotation.z=1.05

  FD(scene,0x8f563d,-9.6,.15,-8.5,1.2,.3)
  FD(scene,0xdba06b,-9.6,3.0,-8.5,.14,5.8)
  const shade=new T.Mesh(new T.CylinderGeometry(1.1,1.8,2.2,32),glowMat(0xffd796))
  shade.position.set(-9.6,6.4,-8.5);scene.add(shade)

  function addHook(id,x,y,z,kind,label,radius=9.5){
    const node=G(scene,x,y,z)
    O(node,glowMat(0x9cf0ff),0,0,0,.26).castShadow=false
    const ring=new T.Mesh(new T.TorusGeometry(.52,.075,8,24),glowMat(0xfff1a8,.92))
    node.add(ring)
    hooks.push({id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius})
  }
  addHook('antenna',0,7.6,9.4,'antenna','白帽绳拉直电视兔耳天线',9.5)
  addHook('curtain',12.4,5.4,-2.5,'curtain','白帽绳拉开厚窗帘',9.8)
  addHook('shelf-star',-9.2,8.4,-4.4,'swing','白帽绳荡上高书架顶',10.5)

  const btnSpecs=[
    {id:3,x:12.6,y:3.0,z:-2.5,hidden:true,label:'窗帘后窗台上的红丝带纽扣'},
    {id:4,x:0,y:.62,z:1.2,hidden:false,label:'茶几底下的红丝带纽扣'},
    {id:5,x:-12.1,y:7.6,z:-6.2,hidden:false,label:'高书架顶层的红丝带纽扣'}
  ]
  for(const sp of btnSpecs){
    const mesh=makeButtonToken(scene,sp.x,sp.y,sp.z)
    mesh.visible=!sp.hidden
    buttons.push({...sp,baseY:sp.y,mesh,collected:false})
  }

  let sofaSquash=0,sofaSquashV=0,curtainProg=0,fanProg=0

  return {
    scene,solids,hooks,buttons,
    sofaCushion,koalaClue,uvClue,beijingPhoto,receipt,flyers,fanBlades,windStreaks,antenna,moonBeam,
    updateBeijingTv,
    triggerSofaBounce(){sofaSquashV=-5.2},
    update(t,dt,st){
      sofaSquashV+=(-sofaSquash*42-sofaSquashV*7)*dt
      sofaSquash+=sofaSquashV*dt
      sofaCushion.scale.y=T.MathUtils.clamp(1+sofaSquash,.65,1.2)

      const targetAnt=st.antennaFixed?0:1.05
      antenna.rotation.z=T.MathUtils.damp(antenna.rotation.z,targetAnt,7,dt)
      const antHook=hooks.find(h=>h.id==='antenna')
      if(antHook)antHook.active=!st.antennaFixed

      if(st.curtainOpen&&curtainProg<1){
        curtainProg=min(1,curtainProg+dt*1.9)
        curtainL.position.z=-4.8-curtainProg*3.4
        curtainR.position.z=-.2+curtainProg*3.4
      }
      moonBeam.visible=st.curtainOpen&&curtainProg>.45
      uvClue.mesh.visible=moonBeam.visible
      if(moonBeam.visible)buttons[0].hidden=false
      const cHook=hooks.find(h=>h.id==='curtain')
      if(cHook)cHook.active=!st.curtainOpen

      if(st.fanOn){
        fanBlades.rotation.z+=dt*18
        fanProg=min(1,fanProg+dt*1.3)
        flyers.forEach((f,i)=>{
          const pT=T.MathUtils.clamp((fanProg-i*.08)/.65,0,1)
          f.position.lerpVectors(f.userData.home,f.userData.blown,pT)
          f.position.y+=sin(pT*PI)*2.4
          f.rotation.x=sin(pT*PI)*1.2
        })
        windStreaks.forEach((w,i)=>{
          w.visible=true
          w.position.x=-5.2+((t*8+i*1.6)%11.5)
        })
      }

      koalaClue.visible=!st.clues.bear
      if(koalaClue.visible)koalaClue.rotation.y=t*2.4

      beijingPhoto.visible=!st.photoBeijing
      if(beijingPhoto.visible)beijingPhoto.rotation.y=PI/2+sin(t*1.5)*.14

      for(const h of hooks){
        h.node.visible=h.active
        if(h.active)h.ring.rotation.y=t*2.4
      }
      for(const bt of buttons){
        bt.mesh.visible=!bt.hidden&&!bt.collected
        if(bt.mesh.visible){
          bt.mesh.rotation.y=t*2.5
          bt.mesh.position.y=bt.baseY+sin(t*3+bt.id)*.16
        }
      }
    }
  }
}
