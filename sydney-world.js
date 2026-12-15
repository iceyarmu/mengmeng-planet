import * as T from 'three'
import {group as G,box as B,ball as O,disc as D,paint} from './art.js'
import bubuSydneyUrl from './bubu-sydney.jpg'
import {makePostcardTexture} from './story-core.js'

const {sin,cos,abs,PI,max,min}=Math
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
  const ring=D(root,new T.MeshStandardMaterial({color:0xd62442,emissive:0x660b1c,emissiveIntensity:.65,roughness:.35}),0,0,0,.44,.14)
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
  // Yellow beak with classic silver-gull red tip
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
  // Glowing stolen window-switch battery held in beak when stealing
  const loot=G(root,0,.62,1.12)
  B(loot,0x49e8b8,0,0,0,.38,.22,.28,.05)
  O(loot,glowMat(0xffe88c),0,.14,0,.1).castShadow=false
  loot.visible=false
  return {root,wings,loot}
}

// =========================================================================
// WORLD A: SYDNEY NIGHT CAR INTERIOR (1:1 homage to Photo 1 + multi-level!)
// =========================================================================
export function buildSydneyCarWorld(){
  const scene=new T.Scene()
  scene.background=new T.Color(0x0b1228)
  scene.fog=new T.FogExp2(0x0c152e,.0072)

  const solids=[]
  const hooks=[]
  const buttons=[]
  const addSolid=(x,z,w,d,h,low=0,tag='')=>{
    const b=new T.Box3(new T.Vector3(x-w/2,low,z-d/2),new T.Vector3(x+w/2,h,z+d/2))
    b.tag=tag
    solids.push(b)
    return b
  }

  // Lighting: cool Sydney starlit night + warm dash light that turns on via Beijing radio!
  const hemi=new T.HemisphereLight(0x9ab8f2,0x2a2d42,1.35)
  scene.add(hemi)
  const moon=new T.DirectionalLight(0xaac8ff,1.35)
  moon.position.set(-14,22,-16)
  moon.castShadow=true
  moon.shadow.mapSize.set(2048,2048)
  Object.assign(moon.shadow.camera,{left:-20,right:20,top:22,bottom:-22,far:70})
  moon.shadow.normalBias=.03
  scene.add(moon)

  // Warm cabin light powered by Beijing's FM 98.6 radio signal!
  const radioGlowLight=new T.PointLight(0xffcb78,0,26,1.35)
  radioGlowLight.position.set(0,6.0,-6.0)
  scene.add(radioGlowLight)

  // Soft overhead courtesy dome light (toggleable!)
  const domeLight=new T.PointLight(0xffe2ad,38,26,1.45)
  domeLight.position.set(0,9.5,2.5)
  scene.add(domeLight)

  // Trunk subtle glow
  const trunkLight=new T.PointLight(0x7aa4e6,18,14,1.5)
  trunkLight.position.set(0,5.5,15.5)
  scene.add(trunkLight)

  // ===== GORGEOUS FULL 3D SYDNEY HARBOURFRONT NIGHT VISTA & CAR EXTERIOR! =====
  const vistaWaterMat=new T.ShaderMaterial({
    transparent:true,
    uniforms:{uTime:{value:0}},
    vertexShader:`
      uniform float uTime;varying float vW;varying vec3 vP;
      void main(){
        vec3 p=position;
        float w=sin(p.x*.22+uTime*1.5)*.14+cos(p.z*.19-uTime*1.2)*.14;
        p.y+=w;vW=w;
        vec4 wp=modelMatrix*vec4(p,1.0);vP=wp.xyz;
        gl_Position=projectionMatrix*viewMatrix*wp;
      }
    `,
    fragmentShader:`
      uniform float uTime;varying float vW;varying vec3 vP;
      void main(){
        vec3 col=mix(vec3(.04,.1,.24),vec3(.09,.25,.42),smoothstep(-.18,.22,vW));
        float spark=pow(max(0.0,sin(vP.x*.85+uTime*2.1)*cos(vP.z*.95-uTime*1.7)),5.0);
        float cityRef=exp(-pow((vP.x-6.0)*.045,2.0))*smoothstep(-16.0,-55.0,vP.z);
        col+=vec3(1.0,.86,.56)*(spark*.32+cityRef*(.22+vW*.7));
        gl_FragColor=vec4(col,.92);
      }
    `
  })
  const vistaWaterGeo=new T.PlaneGeometry(160,120,64,48)
  vistaWaterGeo.rotateX(-PI/2)
  const vistaWater=new T.Mesh(vistaWaterGeo,vistaWaterMat)
  vistaWater.position.set(-10,-1.4,-56)
  scene.add(vistaWater)

  // Starry Southern Sky Dome & Glowing Crescent Moon
  O(scene,glowMat(0xfff5cc),-14,32,-72,3.8).castShadow=false
  O(scene,glowMat(0xaed2ff,.18),-14,32,-72,7.2).castShadow=false
  for(let i=0;i<120;i++){
    const a=i*2.39996,r=46+((i*19)%38),sy=12+((i*13)%32)
    O(scene,glowMat(i%3?0xfff6d6:0xaad6ff),cos(a)*r,sy,sin(a)*r-22,.16+(i%3)*.06).castShadow=false
  }

  // Harbourfront Parking Pier & Seawall Promenade around the parked car!
  B(scene,0x2b3142,-4,-1.0,2.0,44,1.6,42,.15).castShadow=false
  // Timber waterfront guardrail & warm glowing Sydney wharf streetlamps
  for(let lx=-22;lx<=16;lx+=7.5){
    B(scene,0x6e4a38,lx,.8,-18.6,.35,2.0,.35,0).castShadow=false
  }
  B(scene,0x855a44,-3,1.65,-18.6,40,.22,.26,0).castShadow=false
  for(const [lx,lz] of [[-18,-18.2],[15,-18.2],[-22,6]]){
    D(scene,0x252d3e,lx,4.5,lz,.2,9.2)
    O(scene,glowMat(0xffe08e),lx,9.4,lz,.65).castShadow=false
    O(scene,glowMat(0xffd275,.22),lx,9.4,lz,1.65).castShadow=false
  }

  // Real 3D Sydney Harbour Bridge across the northern bay! (z = -52)
  const extBridge=G(scene,2,0,-52)
  const brSteel=new T.MeshStandardMaterial({color:0x667fa3,roughness:.5,metalness:.38})
  const brStone=new T.MeshStandardMaterial({color:0xa3937e,roughness:.85})
  B(extBridge,brSteel,0,9.5,0,84,.95,4.2,.1).castShadow=false
  for(const px of [-24,24]){
    B(extBridge,brStone,px,9.6,0,5.2,21,6.2,.22).castShadow=false
    B(extBridge,0x827362,px,19.8,0,5.8,1.3,6.8,.12).castShadow=false
  }
  for(let i=0;i<22;i++){
    const t0=i/22,t1=(i+1)/22
    const x0=-23.5+t0*47,x1=-23.5+t1*47
    const y0=9.5+sin(t0*PI)*14.2,y1=9.5+sin(t1*PI)*14.2
    const len=Math.hypot(x1-x0,y1-y0),ang=Math.atan2(y1-y0,x1-x0)
    const r1=B(extBridge,brSteel,(x0+x1)/2,(y0+y1)/2,0,len+.2,.82,2.8,0)
    r1.rotation.z=ang;r1.castShadow=false
    const ly0=8.0+sin(t0*PI)*11.2,ly1=8.0+sin(t1*PI)*11.2
    const r2=B(extBridge,brSteel,(x0+x1)/2,(ly0+ly1)/2,0,len+.2,.54,2.3,0)
    r2.rotation.z=Math.atan2(ly1-ly0,x1-x0);r2.castShadow=false
    if(i>1&&i<20){
      B(extBridge,0x88a2c4,x0,(9.5+ly0)/2,0,.15,max(.4,ly0-9.5),.15,0).castShadow=false
      O(extBridge,glowMat(0xffe188),x0,10.5,2.2,.28).castShadow=false
    }
  }

  // Real 3D Glowing Sydney Opera House on the east waterfront! (x = +32, z = -42)
  const extOpera=G(scene,32,-1.2,-42)
  B(extOpera,0x91867b,0,1.4,0,18,2.8,14,.2).castShadow=false
  const opShellMat=new T.MeshStandardMaterial({color:0xfdf7eb,emissive:0x664b2a,emissiveIntensity:.35,roughness:.3})
  const opGlassMat=glowMat(0xffcf7a,.92)
  for(const [sx,sz,w,h,d,tilt] of [[-3.5,-1,5.2,8.4,4.4,-.2],[.8,.2,4.4,6.8,3.8,-.16],[4.5,1.4,3.4,5.2,3.2,-.12]]){
    const dom=new T.Mesh(new T.SphereGeometry(1,20,14,0,PI,0,PI*.58),opShellMat)
    dom.scale.set(w*.62,h,d*.68);dom.position.set(sx,2.8,sz);dom.rotation.set(0,-PI/2,tilt)
    extOpera.add(dom)
    const gl=new T.Mesh(new T.PlaneGeometry(d*1.0,h*.55),opGlassMat)
    gl.position.set(sx-w*.34,2.8+h*.3,sz);gl.rotation.y=-PI/2;extOpera.add(gl)
  }

  // Rotating 3D Luna Park Harbour Ferris Wheel on the west bay! (x = -34, z = -40)
  const ferris=G(scene,-34,11.5,-40)
  ferris.rotation.y=.48
  const wheelRing=G(ferris)
  wheelRing.add(new T.Mesh(new T.TorusGeometry(8.5,.28,8,36),glowMat(0xffd27a,.95)))
  wheelRing.add(new T.Mesh(new T.TorusGeometry(5.8,.16,6,28),glowMat(0x8aefff,.85)))
  for(let i=0;i<12;i++){
    const a=i*PI/6
    const spoke=B(wheelRing,0x92a8cf,cos(a)*4.2,sin(a)*4.2,0,8.4,.14,.14,0)
    spoke.rotation.z=a;spoke.castShadow=false
    O(wheelRing,glowMat(i%2?0xff7da0:0xffe484),cos(a)*8.5,sin(a)*8.5,0,.52).castShadow=false
  }
  for(const s of [-1,1]){
    const leg=B(ferris,0x3a486b,s*3.4,-6.2,-.8,.5,13.5,.5,0)
    leg.rotation.z=s*.26;leg.castShadow=false
  }

  // Glowing Sydney Harbour CBD City Towers in the far distance
  for(let i=0;i<14;i++){
    const tx=-48+i*7.6,tz=-68-(i%3)*7,th=9+(i*7%15)
    B(scene,0x1d2848,tx,th/2-1,tz,4.4,th,4.4,.1).castShadow=false
    for(let wy=2;wy<th-1.5;wy+=2.2){
      if((i+Math.floor(wy))%3!==0)O(scene,glowMat(0xffdf94),tx,wy,tz+2.3,.32,.26,.08).castShadow=false
    }
  }

  // Sculpted Exterior Car Hood, Headlights, Windshield A-Pillars & Side Mirror!
  const carPaint=new T.MeshStandardMaterial({color:0x1b2742,roughness:.28,metalness:.55})
  // Sleek metallic rounded front hood extending out in front of windshield!
  B(scene,carPaint,0,4.6,-15.6,20.2,2.1,7.8,.65)
  // Twin warm glowing car headlights on front bumper
  for(const s of [-1,1]){
    O(scene,glowMat(0xfff1c4),s*7.6,4.4,-19.4,.95,.52,.35).castShadow=false
    O(scene,glowMat(0xffe39a,.24),s*7.6,4.4,-19.8,1.9,.9,.6).castShadow=false
    // Sleek slanted windshield A-pillars framing the harbour panorama!
    const pillar=B(scene,carPaint,s*10.1,7.8,-11.0,.62,5.6,.65,.18)
    pillar.rotation.x=-.24
    // Exterior Wing Mirror housing
    B(scene,carPaint,s*11.6,5.8,-8.8,1.8,1.0,1.2,.32)
  }
  // Windshield wipers resting neatly at bottom of glass
  B(scene,0x171a22,-3.2,5.68,-11.8,5.8,.16,.18,.04).rotation.z=.08
  B(scene,0x171a22,3.6,5.68,-11.8,5.8,.16,.18,.04).rotation.z=.08
  // Metallic Roof Rails & Rear Lip Spoiler on the Car Roof!
  for(const s of [-1,1])B(scene,0x7f8ea8,s*9.4,10.95,1.5,.28,.32,19.5,.08)
  B(scene,carPaint,0,10.95,12.2,20.4,.42,1.6,.22)

  // ===== CAR FLOOR & CABIN WALLS =====
  const charcoal=0x1e212b,trim=0x2c303e,leather=0x262934,roofCol=0x393d4d
  // Main car carpet floor (y = 0)
  B(scene,0x171922,0,-.15,0,21.4,.3,24.4,0).castShadow=false
  // Trunk raised floor (extended cleanly forward to z = 9.8 so there is ZERO pit under the center trunk hatch!)
  B(scene,0x1f222d,0,1.3,14.8,20.8,2.6,10.0,.12)
  addSolid(0,14.8,20.8,10.0,2.6,0,'trunkFloor')

  // Right door panel (solid wall x = +10.4)
  B(scene,trim,10.5,3.2,0,.7,6.4,24,.1)
  B(scene,leather,9.9,3.5,3.0,1.0,.9,14.5,.24) // Right armrest
  addSolid(10.5,0,.8,24,11.5)
  // Left door panel (x = -10.4): lower door always solid, upper window slides open!
  B(scene,trim,-10.5,2.6,0,.7,5.2,24,.1)
  B(scene,leather,-9.85,4.2,6.2,1.3,.7,6.6,.22) // Left rear door armrest step!
  addSolid(-9.85,6.2,1.3,6.6,4.55,3.8,'doorArmrest')
  addSolid(-10.5,-5.5,.8,13,11.5) // Front left pillar & door
  addSolid(-10.5,11.0,.8,3.2,11.5) // Rear C-pillar
  // Lower left door below window (z: 3.0 -> 9.6, solid up to y = 5.2)
  addSolid(-10.5,6.3,.8,6.6,5.2)
  // Sliding Electric Car Window Glass (blocks escape until lowered!)
  const windowGlass=new T.Mesh(
    new T.BoxGeometry(.18,4.6,6.4),
    new T.MeshStandardMaterial({color:0x88b8ff,transparent:true,opacity:.26,roughness:.08,metalness:.25})
  )
  windowGlass.position.set(-10.35,7.3,6.3)
  scene.add(windowGlass)
  const windowBlocker=addSolid(-10.35,6.3,.6,6.6,10.5,5.1,'windowGlass')

  // Car Exterior Roof Deck (playable once you jump out the window for the Sydney Harbour finale!)
  const roofDeck=B(scene,0x252b3d,0,10.55,1.5,21.2,.45,22.5,.2)
  roofDeck.castShadow=false
  // Small exterior mirror step outside left window so jumping onto the roof feels awesome & breezy!
  B(scene,0x2f364c,-11.7,6.2,6.3,2.2,.45,5.2,.18)
  addSolid(-11.7,6.3,2.2,5.2,6.42,5.9,'windowLedge')
  B(scene,0x2f364c,-11.6,8.4,8.2,2.0,.45,3.4,.18)
  addSolid(-11.6,8.2,2.0,3.4,8.62,8.1,'roofStep')
  // Trunk back wall & rear bumper edge
  B(scene,trim,0,6.2,19.7,21.4,7.6,.6,0)
  addSolid(0,19.7,21.4,.8,11)
  // Front firewall behind dashboard
  B(scene,charcoal,0,3.0,-12.0,21.4,6.0,.6,0)
  addSolid(0,-12.0,21.4,.8,11)
  // Rear interior roof dome lamp
  const domeLamp=O(scene,glowMat(0xffe8b0),0,10.15,2.5,.75,.18,.95)
  domeLamp.castShadow=false

  // ===== BACKSEAT (EXACT HOMAGE TO PHOTO 1!) =====
  // Seat cushion (top y = 3.0) with speckled dark fabric texture
  const seatTex=paint(c=>{
    c.fillStyle='#1f222c';c.fillRect(0,0,512,512)
    c.fillStyle='#2f3444'
    for(let i=0;i<36;i++)for(let j=0;j<36;j++){
      if((i+j)%2===0)c.fillRect(i*14+3,j*14+3,4,4)
    }
  })
  seatTex.wrapS=seatTex.wrapT=T.RepeatWrapping;seatTex.repeat.set(3,2)
  const seatMat=new T.MeshStandardMaterial({map:seatTex,roughness:.9})
  B(scene,seatMat,0,2.45,7.4,19.4,1.1,5.4,.35)
  addSolid(0,7.4,19.4,5.4,3.0,2.22,'backseat')
  // Under-backseat side supports leaving a spacious crawl footwell (height 2.22 > Bubu 2.05 so Bubu NEVER gets wedged!)
  B(scene,charcoal,-8.5,1.1,7.4,2.0,2.2,5.0,.1)
  B(scene,charcoal,8.5,1.1,7.4,2.0,2.2,5.0,.1)
  addSolid(-8.5,7.4,2.0,5.0,2.2)
  addSolid(8.5,7.4,2.0,5.0,2.2)
  // Twin soft floor step cushions from footwell up onto backseat so Bubu can always climb back up effortlessly!
  B(scene,0x454a5c,-2.8,.8,3.6,2.8,1.6,2.2,.25)
  addSolid(-2.8,3.6,2.8,2.2,1.6)
  B(scene,0x454a5c,2.8,.8,3.6,2.8,1.6,2.2,.25)
  addSolid(2.8,3.6,2.8,2.2,1.6)

  // Backrest Left & Right wings (leaving center hatch x ∈ [-2.3, 2.3] for Trunk Secret Room!)
  B(scene,seatMat,-6.0,5.8,10.5,7.4,5.8,1.4,.4)
  B(scene,seatMat,6.0,5.8,10.5,7.4,5.8,1.4,.4)
  addSolid(-6.0,10.5,7.4,1.4,8.7,3.0)
  addSolid(6.0,10.5,7.4,1.4,8.7,3.0)
  // Top bar above center trunk hatch
  B(scene,seatMat,0,7.6,10.5,4.8,2.2,1.4,.35)
  addSolid(0,10.5,4.8,1.4,8.7,6.5)

  // Pushable Center Armrest Trunk Hatch! (Bubu pushes down with Heavy Push / E)
  const trunkHatch=G(scene,0,3.0,10.5)
  B(trunkHatch,0x34394a,0,1.65,0,4.2,3.3,.9,.28)
  // Strap pull-tab on hatch
  B(trunkHatch,0xc81f38,0,2.5,-.52,.55,.85,.14,.04)
  const trunkBlocker=addSolid(0,10.5,4.4,1.3,6.4,3.0,'trunkHatch')

  // Photo 1 Iconic Prop #1: GREEN PLASTIC STORAGE CRATE with purple box inside! (-5.4, 3.0, 7.6)
  const crate=G(scene,-5.4,3.0,7.6)
  B(crate,0x439c44,0,1.15,0,3.5,2.3,3.2,.14)
  B(crate,0x2f7531,0,2.25,0,3.2,.2,2.9,.05)
  // Purple box, striped bag, orange packet peeking out just like Photo 1!
  B(crate,0x632d69,.45,2.55,-.3,1.5,1.2,1.8,.08).rotation.z=-.18
  B(crate,0xd9dde6,-.75,2.45,.2,1.2,1.0,1.5,.08).rotation.z=.15
  B(crate,0xf07b32,.15,2.4,.85,1.2,.6,.7,.08)
  addSolid(-5.4,7.6,3.5,3.2,5.3,3.0,'greenCrate')

  // Photo 1 Iconic Prop #2: FOLDED GREY BLANKET (Stomp to pop out Hidden Button #1!)
  const blanket=G(scene,3.4,3.0,6.6)
  B(blanket,0x8b929e,0,.55,0,3.2,1.1,2.9,.42)
  B(blanket,0x9fa7b3,.25,.95,-.2,2.4,.55,2.1,.28)
  const blanketBox=addSolid(3.4,6.6,3.2,2.9,4.1,3.0,'blanket')

  // Photo 1 Iconic Prop #3: CREAM PATTERNED CUSHION on right side
  const sidePillow=G(scene,7.7,3.0,7.6)
  B(sidePillow,0xe9dcc8,0,.45,0,2.8,.9,3.5,.36)
  addSolid(7.7,7.6,2.8,3.5,3.9,3.0,'sidePillow')

  // ===== TRUNK SECRET ROOM PROPS (z: 11.4 -> 19.2) =====
  // Big vintage caramel travel suitcase (Button #3 on top!)
  B(scene,0x9e643e,5.2,3.8,15.6,4.2,2.4,3.4,.22)
  B(scene,0xd8a866,5.2,5.02,15.6,4.3,.14,3.5,.04)
  addSolid(5.2,15.6,4.2,3.4,5.05,2.6,'suitcase')
  // Step toolbox beside suitcase
  B(scene,0x49617a,1.2,3.3,15.6,2.2,1.4,2.2,.14)
  addSolid(1.2,15.6,2.2,2.2,4.0,2.6,'toolbox')
  // Red reflective warning triangle on left trunk
  const tri=new T.Mesh(new T.ConeGeometry(1.1,1.8,3),new T.MeshStandardMaterial({color:0xe83b44,emissive:0x6e1018}))
  tri.position.set(-6.4,3.5,14.8);scene.add(tri)
  // Collectible Spare 15A Yellow Car Fuse in Trunk (-4.0, 3.25, 17.2)
  const fuseProp=G(scene,-4.0,3.25,17.2)
  B(fuseProp,0xffd23f,0,0,0,.9,.55,.35,.08)
  B(fuseProp,0xdce4ee,-.25,-.38,0,.18,.35,.12,0)
  B(fuseProp,0xdce4ee,.25,-.38,0,.18,.35,.12,0)
  O(fuseProp,glowMat(0xffe985,.32),0,0,0,.85).castShadow=false

  // Polaroid #1 in Trunk (Photo 1 real image!)
  const sydneyPhoto=makePolaroid3D(scene,7.2,3.55,17.8,bubuSydneyUrl,-.45)

  // ===== FRONT CABIN (RIGHT-HAND DRIVE AUSTRALIAN SEDAN!) =====
  // Center Console Bridge connecting backseat to dash
  B(scene,trim,0,1.6,-1.6,3.8,3.2,10.0,.24)
  B(scene,leather,0,3.35,.8,3.4,.5,4.2,.22)
  addSolid(0,-1.6,3.8,10.0,3.5,0,'console')

  // Front Left Passenger Seat (-5.8, -2.8) & Front Right Driver Seat (+5.8, -2.8)
  for(const sx of [-5.8,5.8]){
    B(scene,seatMat,sx,2.55,-2.8,4.6,.9,4.6,.34)
    addSolid(sx,-2.8,4.6,4.6,3.0,2.22,'frontSeat')
    // Seat backrest (south side of front seat, facing forward -Z)
    B(scene,seatMat,sx,5.1,-.35,4.5,4.6,1.1,.36)
    addSolid(sx,-.35,4.5,1.1,7.4,2.8)
    // Headrest
    B(scene,seatMat,sx,8.0,-.35,2.4,1.3,.9,.34)
    // Slim seat pillars underneath so Bubu can explore the footwell tunnel!
    B(scene,charcoal,sx-1.7,.95,-2.8,.45,1.9,.45,0)
    B(scene,charcoal,sx+1.7,.95,-2.8,.45,1.9,.45,0)
  }

  // Dashboard (x ∈ [-9.6, 9.6], z ∈ [-11.5, -7.2], top y = 5.4)
  B(scene,trim,0,2.7,-9.4,19.4,5.4,4.5,.28)
  B(scene,0x252938,0,5.48,-9.6,19.4,.28,4.6,.12)
  addSolid(0,-9.4,19.4,4.5,5.6,0,'dashboard')
  // Step box from console up to dashboard (offset right so center radio screen stays 100% visible!)
  B(scene,0x3c4256,2.8,4.25,-6.8,2.2,1.1,1.6,.18)
  addSolid(2.8,-6.8,2.2,1.6,4.8,3.3,'dashStep')

  // RIGHT SIDE (Driver — Australia RHD!): Giant Steering Wheel + Horn Pad!
  const wheelGroup=G(scene,5.6,6.15,-6.9)
  wheelGroup.rotation.x=-.42
  const wheelRim=new T.Mesh(new T.TorusGeometry(1.55,.22,12,32),new T.MeshStandardMaterial({color:0x1b1d24,roughness:.5}))
  wheelGroup.add(wheelRim)
  B(wheelGroup,0x2c303d,0,0,0,2.9,.32,.22,.08)
  B(wheelGroup,0x2c303d,0,-.72,0,.36,1.4,.22,.08)
  const hornMat=new T.MeshStandardMaterial({color:0x394052,emissive:0xc96b20,emissiveIntensity:.35})
  const hornPad=D(wheelGroup,hornMat,0,0,.08,.62,.28)
  hornPad.rotation.x=PI/2
  // Expanding horn visual pulse ring
  const hornRing=new T.Mesh(new T.TorusGeometry(1.2,.12,8,32),glowMat(0xffdf7a,.0))
  hornRing.position.set(5.6,6.3,-6.9)
  hornRing.rotation.x=PI/2
  scene.add(hornRing)

  // CENTER DASH: Car Stereo / Cross-Hemisphere Radio Screen!
  const radioCanvas=document.createElement('canvas')
  radioCanvas.width=512;radioCanvas.height=256
  const radioCtx=radioCanvas.getContext('2d')
  const radioTex=new T.CanvasTexture(radioCanvas)
  radioTex.colorSpace=T.SRGBColorSpace
  const radioScreen=new T.Mesh(new T.PlaneGeometry(3.5,1.7),new T.MeshBasicMaterial({map:radioTex}))
  radioScreen.position.set(0,4.55,-7.12)
  scene.add(radioScreen)
  function updateCarRadioScreen(linked,powerOn,unlocked,flashing=false){
    radioCtx.fillStyle=flashing?'#fff0a8':linked?'#3d2b1c':'#101c24'
    radioCtx.fillRect(0,0,512,256)
    radioCtx.strokeStyle=linked?'#ffd57a':'#3b7a6b'
    radioCtx.lineWidth=10
    radioCtx.strokeRect(8,8,496,240)
    radioCtx.textAlign='center'
    radioCtx.fillStyle=flashing?'#4d2210':linked?'#ffe39b':'#66c9a8'
    radioCtx.font='bold 46px monospace'
    if(flashing){
      radioCtx.fillText('★ 北京电波闪耀! ★',256,115)
      radioCtx.font='bold 34px sans-serif'
      radioCtx.fillText('快看这里，海鸥！',256,178)
    }else if(unlocked){
      radioCtx.fillText('SYDNEY ⇄ BEIJING',256,95)
      radioCtx.font='bold 36px sans-serif'
      radioCtx.fillStyle='#9effc9'
      radioCtx.fillText('✓ 安全锁已解除 · 车窗就绪',256,175)
    }else if(powerOn){
      radioCtx.fillText('FM 98.6 · 已通电',256,95)
      radioCtx.font='bold 34px sans-serif'
      radioCtx.fillStyle='#ffb88a'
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

  // LEFT SIDE (Passenger — Australia RHD!): Pullable Glovebox!
  const glovePivot=G(scene,-5.8,3.25,-7.12)
  B(glovePivot,0x343a4c,0,1.0,0,4.2,2.0,.24,.08)
  B(glovePivot,0xc81f38,0,1.65,.16,1.1,.28,.16,.05) // Red handle
  // Frequency Card & Flashlight inside glovebox (revealed when opened!)
  const freqCard=G(scene,-5.8,3.9,-6.6)
  B(freqCard,0xfff3cf,0,0,0,1.3,.9,.08,.03)
  makePanel(freqCard,0,0,.05,1.15,.75,c=>{
    c.fillStyle='#fff4d2';c.fillRect(0,0,512,512)
    c.fillStyle='#c81f38';c.font='bold 95px monospace';c.textAlign='center'
    c.fillText('FM 98.6',256,230)
    c.fillStyle='#3b2d47';c.font='bold 56px sans-serif'
    c.fillText('BEIJING HOME',256,340)
  })
  freqCard.visible=false

  // OVERHEAD: Rearview Mirror + Dangling Koala Charm (Red Ribbon Grapple!) + Sun Visor!
  const mirror=G(scene,0,8.7,-8.6)
  B(mirror,0x1d202b,0,0,0,2.6,.7,.4,.12)
  const koala=G(mirror,0,-.95,0)
  O(koala,0x949ba8,0,0,0,.38,.36,.32)
  for(const s of [-1,1])O(koala,0x7e8592,s*.32,.14,0,.2,.2,.1)
  O(koala,0x252830,0,-.04,.3,.1,.14,.08)

  // Sun Visor Platform (Right front overhead — stomp/interact to drop Spare Car Key!)
  const visor=G(scene,5.6,8.2,-9.2)
  B(visor,0x494f63,0,0,0,4.2,.36,2.2,.1)
  addSolid(5.6,-9.2,4.2,2.2,8.4,8.0,'visor')
  const carKey=G(scene,5.6,8.65,-9.2)
  B(carKey,0x262934,0,0,0,.7,.26,1.1,.08)
  B(carKey,0xffe078,0,0,.75,.28,.08,.85,.02)
  O(carKey,glowMat(0xffe785,.35),0,0,0,.95).castShadow=false

  // Mischievous Sydney Seagull!
  const seagull=makeSeagull(scene)
  seagull.root.position.set(2.2,7.2,-12.6)
  seagull.root.rotation.y=PI

  // ===== SYDNEY GRAPPLE HOOKS (Red Ribbon!) =====
  function addHook(id,x,y,z,kind,label,radius=8.8){
    const node=G(scene,x,y,z)
    O(node,glowMat(0xff6c82),0,0,0,.26).castShadow=false
    const ring=new T.Mesh(new T.TorusGeometry(.52,.075,8,24),glowMat(0xffd785,.92))
    node.add(ring)
    hooks.push({id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius})
  }
  addHook('glovebox',-5.8,4.9,-6.9,'glovebox','红丝带拉开手套箱',7.8)
  addHook('koala-swing',0,7.7,-8.6,'swing','红丝带勾住小考拉荡上遮阳板',10.2)
  addHook('window-hook',-10.2,8.4,6.3,'swing','红丝带跃上悉尼车顶！',9.5)
  hooks.find(h=>h.id==='window-hook').active=false
  addHook('gull-snatch',0,6.5,-7.8,'gull','红丝带夺回升窗开关！',10.5)
  hooks.find(h=>h.id==='gull-snatch').active=false

  // ===== 3 HIDDEN RED-RIBBON BUTTONS IN SYDNEY CAR =====
  // #0: Inside Grey Blanket (hidden until stomped!)
  // #1: Deep in Passenger Footwell under dash
  // #2: Top of Trunk Suitcase
  const btnSpecs=[
    {id:0,x:3.4,y:4.65,z:6.6,hidden:true,label:'灰毯子褶皱里的红丝带纽扣'},
    {id:1,x:-7.8,y:.85,z:-5.8,hidden:false,label:'前排脚坑暗格里的红丝带纽扣'},
    {id:2,x:5.2,y:5.85,z:15.6,hidden:false,label:'后备箱行李顶上的红丝带纽扣'}
  ]
  for(const sp of btnSpecs){
    const mesh=makeButtonToken(scene,sp.x,sp.y,sp.z)
    mesh.visible=!sp.hidden
    buttons.push({...sp,baseY:sp.y,mesh,collected:false})
  }

  let gloveProgress=0,trunkProgress=0,windowProgress=0,hornPulse=0

  return {
    scene,solids,hooks,buttons,
    trunkHatch,trunkBlocker,windowGlass,windowBlocker,
    glovePivot,freqCard,fuseProp,sydneyPhoto,carKey,visor,koala,
    blanket,blanketBox,seagull,hornPad,hornRing,radioGlowLight,domeLight,
    updateCarRadioScreen,
    triggerHornVisual(){hornPulse=1},
    update(t,dt,st){
      // Animations
      vistaWaterMat.uniforms.uTime.value=t
      wheelRing.rotation.z=t*.22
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

      // Beijing warm radio light illuminates the dark Sydney cabin!
      const targetGlow=st.radioFlashing?115:st.radioLinked?68:0
      radioGlowLight.intensity=T.MathUtils.damp(radioGlowLight.intensity,targetGlow,5,dt)
      if(st.radioLinked){
        scene.background.lerp(new T.Color(0x131a38),dt*2)
      }

      // Window glass lowers once seagull defeated!
      if(st.windowOpen&&windowProgress<1){
        windowProgress=min(1,windowProgress+dt*.85)
        windowGlass.position.y=7.3-windowProgress*4.9
        if(windowProgress>.7){
          windowBlocker.min.set(999,999,999);windowBlocker.max.set(999,999,999)
          const wh=hooks.find(h=>h.id==='window-hook')
          if(wh)wh.active=true
        }
      }

      // Horn pulse visual
      if(hornPulse>0){
        hornPulse=max(0,hornPulse-dt*2.2)
        hornRing.scale.setScalar(1+(1-hornPulse)*3.2)
        hornRing.material.opacity=hornPulse*.85
      }

      // Seagull animation by stage
      seagull.wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*(.22+.45*sin(t*(st.gullActive?14:4))))
      const gullHook=hooks.find(h=>h.id==='gull-snatch')
      if(st.gullDefeated){
        // Flies happily away outside into Sydney sky!
        seagull.loot.visible=false
        seagull.root.position.lerp(new T.Vector3(-12,13,-14),1-Math.exp(-2*dt))
        if(gullHook)gullHook.active=false
      }else if(st.gullActive){
        seagull.loot.visible=true
        if(st.gullStunned>0){
          // Dizzy and hovering low right over the glowing radio console so Bubu can snatch the switch!
          seagull.root.position.lerp(new T.Vector3(0,6.3,-7.6),1-Math.exp(-8*dt))
          seagull.root.rotation.y+=dt*8
          if(gullHook){
            gullHook.active=true
            gullHook.pos.copy(seagull.root.position)
            gullHook.node.position.copy(gullHook.pos)
          }
        }else{
          // Swooping playfully between front seats & dash!
          const gx=sin(t*1.65)*5.8
          const gz=-7.6+cos(t*1.1)*2.4
          const gy=st.radioFlashing?6.4:8.1+sin(t*3.2)*.45
          seagull.root.position.lerp(new T.Vector3(gx,gy,gz),1-Math.exp(-5*dt))
          seagull.root.rotation.y=Math.atan2(cos(t*1.65),-sin(t*1.1))
          if(gullHook)gullHook.active=false
        }
      }else{
        // Peeking curiously outside the windshield!
        seagull.root.position.set(2.2+sin(t*.9)*1.4,7.2+sin(t*2)*.25,-12.4)
        seagull.root.rotation.y=0
      }

      // Hooks & buttons spin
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
// WORLD B: BEIJING MIDNIGHT LIVING ROOM (Luigi's Mansion style causal room!)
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
  lamp.position.set(-9.0,6.5,-8.0)
  scene.add(lamp)
  const roomMoon=new T.DirectionalLight(0x9ec4ff,1.25)
  roomMoon.position.set(14,18,-2)
  roomMoon.castShadow=true
  roomMoon.shadow.mapSize.set(2048,2048)
  Object.assign(roomMoon.shadow.camera,{left:-18,right:18,top:18,bottom:-18,far:55})
  scene.add(roomMoon)

  // Warm wood floor & walls (28 x 24)
  for(let i=0;i<24;i++){
    B(scene,[0x95604e,0xa36b56,0x8d5949][i%3],0,-.12,i-11.5,28,.24,.98,.01).castShadow=false
  }
  const wDefs=[[0,6.5,-12,28,13,0],[0,6.5,12,28,13,PI],[-14,6.5,0,24,13,PI/2],[14,6.5,0,24,13,-PI/2]]
  for(const [x,y,z,w,h,ry] of wDefs){
    const wg=G(scene,x,0,z);wg.rotation.y=ry
    B(wg,0x3f476e,0,y,-.2,w,h,.4,0).castShadow=false
    B(wg,0x2f4e75,0,1.6,.04,w,3.2,.14,0).castShadow=false
    B(wg,0xc49a74,0,3.25,.1,w,.22,.22,0).castShadow=false
  }

  // Cozy rug
  const rug=makePanel(scene,0,.02,1.2,16,11.5,c=>{
    c.fillStyle='#a84854';c.fillRect(0,0,512,512)
    c.strokeStyle='#f5c47c';c.lineWidth=14;c.strokeRect(24,24,464,464)
    c.strokeStyle='#e88a74';c.lineWidth=6;c.strokeRect(52,52,408,408)
  },0,-PI/2)
  rug.mesh.receiveShadow=true

  // ===== 1. BOUNCY SOFA + LOW UNDER-SOFA CRAWL TUNNEL (Ball Mode!) =====
  const sofa=G(scene,0,0,-8.6)
  for(const sx of [-5.2,5.2])for(const sz of [-1.8,1.8]){
    B(sofa,0x8f563d,sx,.65,sz,.55,1.3,.55)
    addSolid(sx,sz-8.6,.55,.55,1.3)
  }
  // Base raised at y = 1.25 so standing Mengmeng (1.82) cannot walk under, Plush Ball (0.84) rolls right under!
  B(sofa,0x27576e,0,1.65,0,11.6,.8,4.6,.3)
  const sofaCushion=B(sofa,0x4ea09e,0,2.45,.25,11.0,1.0,4.1,.42)
  B(sofa,0x3c848c,0,3.9,-1.7,11.2,3.4,1.3,.52)
  addSolid(0,-8.6,11.6,4.6,2.95,1.25,'sofa')
  addSolid(0,-10.3,11.2,1.3,5.6,2.95)
  // Side ottoman step to climb sofa easily
  B(scene,0xf2b563,-6.8,.75,-6.4,2.4,1.5,2.2,.28)
  addSolid(-6.8,-6.4,2.4,2.2,1.5)

  // Under-sofa hidden Koala Keychain (Code Clue #3: 熊 = 5!)
  const koalaClue=G(scene,0,.55,-8.8)
  O(koalaClue,0x9aa4b5,0,0,0,.44,.42,.36)
  O(koalaClue,glowMat(0xffe788,.35),0,0,0,.8).castShadow=false

  // ===== 2. TALL BOOKSHELF + MOONLIGHT UV CLUE #1 (月 = 2!) + LOFT =====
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

  // Hidden UV Glow Sticker on Bookshelf side (ONLY appears once Curtains are pulled open!)
  const uvClue=makePanel(scene,-10.85,2.35,-4.2,2.2,1.7,c=>{
    c.clearRect(0,0,512,512)
    c.fillStyle='rgba(128,238,255,0.22)'
    c.fillRect(24,24,464,464)
    c.strokeStyle='#96f4ff';c.lineWidth=14;c.strokeRect(32,32,448,448)
    c.fillStyle='#dffbff';c.textAlign='center'
    c.font='bold 78px sans-serif';c.fillText('月 · 2',256,230)
    c.font='bold 42px sans-serif';c.fillText('SYDNEY PLATE',256,345)
  },PI/2,0,true)
  uvClue.mesh.visible=false

  // Polaroid #2 on top of bookshelf!
  const beijingPhoto=makePolaroid3D(scene,-12.1,7.65,-2.0,makePostcardTexture('sydney-radio'),PI/2)

  // ===== 3. PULLABLE CURTAIN WINDOW + MOONLIGHT BEAM (Right Wall) =====
  const win=G(scene,13.65,5.6,-2.5)
  win.rotation.y=-PI/2
  makePanel(win,0,0,0,9.5,6.8,c=>{
    const g=c.createLinearGradient(0,0,0,512)
    g.addColorStop(0,'#0e153d');g.addColorStop(1,'#4d66b5')
    c.fillStyle=g;c.fillRect(0,0,512,512)
    c.fillStyle='#fff4cc';c.beginPath();c.arc(260,150,58,0,PI*2);c.fill()
    c.fillStyle='#fff';for(let i=0;i<70;i++)c.fillRect((i*71)%512,(i*i*53)%320,3,3)
  })
  for(const fx of [-4.75,0,4.75])B(win,0xfff0d0,fx,0,.16,.24,6.9,.22).castShadow=false
  for(const fy of [-3.4,0,3.4])B(win,0xfff0d0,0,fy,.16,9.6,.24,fy<0?1.1:.22).castShadow=false
  // Window sill step (Button #4 hides behind the curtains!)
  addSolid(12.9,-2.5,1.8,9.4,2.25,0,'windowSill')
  B(scene,0xfff0d0,12.9,1.12,-2.5,1.8,2.24,9.4,.12)

  // Curtain Panels (Left & Right slide apart when Mengmeng pulls with White Hoodie Strings!)
  const curtainL=B(scene,0x55568f,13.1,4.8,-4.8,.5,8.2,4.7,.18)
  const curtainR=B(scene,0x55568f,13.1,4.8,-.2,.5,8.2,4.7,.18)
  // Translucent 3D Moonlight Beam shining across room onto Bookshelf UV Sticker!
  const moonBeam=new T.Mesh(
    new T.CylinderGeometry(1.1,2.9,24,16,1,true),
    new T.MeshBasicMaterial({color:0xb8e6ff,transparent:true,opacity:.14,side:T.DoubleSide,depthWrite:false})
  )
  moonBeam.position.set(1.5,3.8,-3.3)
  moonBeam.rotation.z=PI/2-.16
  moonBeam.visible=false
  scene.add(moonBeam)

  // ===== 4. STANDING FAN + COFFEE TABLE FLYING FLYERS PUZZLE (Clue #2: 风 = 9!) =====
  // Coffee table (0, 0, 1.2)
  B(scene,0xdba06b,0,2.0,1.2,6.4,.42,3.8,.16)
  addSolid(0,1.2,6.4,3.8,2.22,1.8,'coffeeTable')
  for(const lx of [-2.7,2.7])for(const lz of [-.2,2.6]){
    B(scene,0x8f563d,lx,.9,lz,.38,1.8,.38)
    addSolid(lx,lz,.38,.38,1.8)
  }
  // Rental Receipt on table (covered by flyers until fan blows them away!)
  const receipt=makePanel(scene,0,2.24,1.2,2.0,1.5,c=>{
    c.fillStyle='#fff6dc';c.fillRect(0,0,512,512)
    c.strokeStyle='#d6844b';c.lineWidth=12;c.strokeRect(18,18,476,476)
    c.fillStyle='#3c2a3e';c.textAlign='center'
    c.font='bold 42px sans-serif';c.fillText('SYDNEY CAR RENTAL',256,120)
    c.fillStyle='#d43850';c.font='bold 115px sans-serif';c.fillText('风 · 9',256,285)
    c.fillStyle='#635068';c.font='bold 36px sans-serif';c.fillText('LOCK CODE #2',256,395)
  },0,-PI/2)

  // Stack of 5 colorful flyers piled right over the receipt!
  const flyers=Array.from({length:5},(_,i)=>{
    const f=B(scene,[0xfff4d8,0xffcfd9,0xc7ebff,0xffe4a8,0xd9f5c4][i],(i%2-.5)*.45,2.28+i*.05,1.2+(i-2)*.14,2.4,.045,1.75,.01)
    f.rotation.y=(i-2)*.22
    f.userData={home:f.position.clone(),blown:new T.Vector3(5.8+i*.9,.08,1.2+(i-2)*1.3)}
    return f
  })

  // Retro Standing Fan on the left of the coffee table (-6.6, 0, 1.2)
  const fanGroup=G(scene,-6.6,0,1.2)
  D(fanGroup,0x499a9e,0,.18,0,1.0,.36)
  D(fanGroup,0xdce4ee,0,1.55,0,.15,2.7)
  const fanHead=G(fanGroup,0,2.95,0)
  fanHead.rotation.y=PI/2
  const fanCage=new T.Mesh(new T.TorusGeometry(1.1,.08,10,28),new T.MeshStandardMaterial({color:0xdce4ee}))
  fanHead.add(fanCage)
  const fanBlades=G(fanHead)
  for(let i=0;i<4;i++){
    const bl=B(fanBlades,0x67d4ce,0,0,0,.36,1.85,.08,.03)
    bl.rotation.z=i*PI/4
  }
  addSolid(-6.6,1.2,2.0,2.0,3.8)
  // Animated wind stream ribbons when fan is ON!
  const windStreaks=Array.from({length:8},(_,i)=>{
    const m=B(scene,glowMat(0xd6f6ff,.55),-4.5+i*1.2,2.6+(i%3-.5)*.4,1.2+(i%2-.5)*.9,1.1,.05,.05,0)
    m.visible=false
    return m
  })

  // ===== 5. BEIJING VINTAGE TV & RADIO CONSOLE (0, 0, 9.8) =====
  const tv=G(scene,0,0,10.2)
  tv.rotation.y=PI
  B(tv,0x8f563d,0,1.25,0,12.5,2.5,2.4,.16)
  addSolid(0,10.2,12.5,2.4,2.52)
  // Retro TV box
  B(tv,0x342942,0,4.7,0,7.4,4.4,1.5,.22)
  addSolid(0,10.2,7.4,1.5,7.0,2.52)
  // Beijing TV Screen Canvas
  const tvCanvas=document.createElement('canvas')
  tvCanvas.width=512;tvCanvas.height=256
  const tvCtx=tvCanvas.getContext('2d')
  const tvTex=new T.CanvasTexture(tvCanvas)
  tvTex.colorSpace=T.SRGBColorSpace
  const tvScreen=new T.Mesh(new T.PlaneGeometry(6.3,3.5),new T.MeshBasicMaterial({map:tvTex}))
  tvScreen.position.set(0,4.7,.8)
  tv.add(tvScreen)

  function updateBeijingTv(antennaFixed,radioLinked,flashing=false){
    tvCtx.fillStyle=flashing?'#ffe68c':radioLinked?'#332445':'#181c2c'
    tvCtx.fillRect(0,0,512,256)
    tvCtx.textAlign='center'
    if(flashing){
      tvCtx.fillStyle='#3d1c2e'
      tvCtx.font='bold 52px sans-serif'
      tvCtx.fillText('★ 正在向悉尼闪光! ★',256,145)
    }else if(radioLinked){
      tvCtx.fillStyle='#ffe394'
      tvCtx.font='bold 42px monospace'
      tvCtx.fillText('FM 98.6 · 悉尼连线中',256,105)
      tvCtx.fillStyle='#9cf4d8'
      tvCtx.font='bold 34px sans-serif'
      tvCtx.fillText('♥ 听见布布的声音啦！',256,178)
    }else if(antennaFixed){
      tvCtx.fillStyle='#96dfff'
      tvCtx.font='bold 40px sans-serif'
      tvCtx.fillText('天线已拉直！',256,108)
      tvCtx.font='bold 32px sans-serif'
      tvCtx.fillText('按 E 打开调频旋钮对准频道',256,174)
    }else{
      // TV static noise
      for(let i=0;i<90;i++){
        tvCtx.fillStyle=i%2?'#525870':'#2b3042'
        tvCtx.fillRect((i*73)%512,(i*41)%256,36,6)
      }
      tvCtx.fillStyle='#ffd294'
      tvCtx.font='bold 36px sans-serif'
      tvCtx.fillText('📡 信号微弱 · 天线歪了',256,140)
    }
    tvTex.needsUpdate=true
  }
  updateBeijingTv(false,false)

  // Bent Rabbit-Ear Antenna on TV (Mengmeng pulls straight with White Hoodie Strings!)
  const antenna=G(scene,0,6.9,10.2)
  const earL=B(antenna,0xdce4ee,-.5,.95,0,.1,2.2,.1,.02)
  const earR=B(antenna,0xdce4ee,.5,.95,0,.1,2.2,.1,.02)
  O(antenna,0xff627d,-.95,1.95,0,.18)
  O(antenna,0xff627d,.95,1.95,0,.18)
  antenna.rotation.z=1.05 // Starts visibly bent sideways!

  // Cozy Floor Lamp
  D(scene,0x8f563d,-9.6,.15,-8.5,1.2,.3)
  D(scene,0xdba06b,-9.6,3.0,-8.5,.14,5.8)
  const shade=new T.Mesh(new T.CylinderGeometry(1.1,1.8,2.2,32),glowMat(0xffd796))
  shade.position.set(-9.6,6.4,-8.5);scene.add(shade)

  // ===== BEIJING GRAPPLE HOOKS (White Hoodie Strings!) =====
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

  // ===== 3 HIDDEN RED-RIBBON BUTTONS IN BEIJING LIVING ROOM =====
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
      // Sofa elastic bounce
      sofaSquashV+=(-sofaSquash*42-sofaSquashV*7)*dt
      sofaSquash+=sofaSquashV*dt
      sofaCushion.scale.y=T.MathUtils.clamp(1+sofaSquash,.65,1.2)

      // Antenna straightens smoothly
      const targetAnt=st.antennaFixed?0:1.05
      antenna.rotation.z=T.MathUtils.damp(antenna.rotation.z,targetAnt,7,dt)
      const antHook=hooks.find(h=>h.id==='antenna')
      if(antHook)antHook.active=!st.antennaFixed

      // Curtains open -> Moonlight beam & UV Sticker & Button #3 revealed!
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

      // Standing fan spins & blows flyers off coffee table!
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
