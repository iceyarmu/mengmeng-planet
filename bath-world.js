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

// Custom adorable 3D Sailor Rubber Duck Pal (小鸭子 · 嘎嘎)
function buildDuckPal(parent){
  const root=G(parent)
  const pivot=G(root,0,.46,0)
  O(pivot,0xffd84a,0,0,0,.48,.42,.58)
  // Tail tuft
  O(pivot,0xffd84a,0,.12,-.52,.22,.2,.26)
  // Wings
  const wings=[]
  for(const s of [-1,1]){
    const w=G(pivot,s*.46,.04,0)
    O(w,0xffca2c,0,0,0,.14,.22,.36)
    wings.push(w)
  }
  // Head & Sailor Hat
  const head=G(pivot,0,.48,.22)
  O(head,0xffdc58,0,0,0,.36,.34,.35)
  // Orange bill
  O(head,0xff7b29,0,-.06,.34,.22,.1,.22)
  for(const s of [-1,1]){
    O(head,0x1f1924,s*.15,.06,.28,.055,.065,.035)
    O(head,0xffffff,s*.15-.015,.08,.31,.018)
    O(head,0xff96a4,s*.24,-.03,.22,.055,.03,.02)
  }
  // Little blue & white sailor cap!
  D(head,0xffffff,0,.32,-.02,.24,.12)
  D(head,0x2b6ec9,0,.25,-.02,.27,.06)
  // Cute red bow tie
  for(const s of [-1,1])O(pivot,0xf0485c,s*.1,.22,.46,.1,.07,.05)
  O(pivot,0xff7585,0,.22,.48,.06)

  function animate(time,cheer=false){
    pivot.position.y=.46+abs(sin(time*(cheer?8:3.2)))*(cheer?.2:.04)
    pivot.rotation.z=sin(time*3.2)*.07
    head.rotation.y=sin(time*1.8)*.2
    for(let i=0;i<2;i++){
      const s=i*2-1
      wings[i].rotation.z=s*(cheer?.7+.5*sin(time*14):.15+.1*sin(time*4))
    }
  }
  return {root,animate}
}

// Custom GLSL Shader Water Material for the Giant Bathtub Ocean!
function createWaterShader(){
  return new T.ShaderMaterial({
    transparent:true,
    uniforms:{
      uTime:{value:0},
      uDeep:{value:new T.Color(0x1f9bc4)},
      uShallow:{value:new T.Color(0x7beeff)},
      uFoam:{value:new T.Color(0xe8fcff)}
    },
    vertexShader:`
      uniform float uTime;
      varying vec2 vUv;
      varying float vWave;
      void main(){
        vUv=uv;
        vec3 pos=position;
        float w=sin(pos.x*.55+uTime*2.1)*cos(pos.z*.5+uTime*1.7)*.11
               +sin((pos.x+pos.z)*.35-uTime*2.8)*.06;
        pos.y+=w;
        vWave=w;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.0);
      }
    `,
    fragmentShader:`
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uFoam;
      varying vec2 vUv;
      varying float vWave;
      void main(){
        float shimmer=sin(vUv.x*34.0+uTime*2.6)*cos(vUv.y*30.0-uTime*2.2);
        float t=clamp(.5+vWave*3.4+shimmer*.14,0.0,1.0);
        vec3 col=mix(uDeep,uShallow,t);
        float foam=smoothstep(.76,.96,t);
        col=mix(col,uFoam,foam*.75);
        // Edge foam rim
        float edge=max(abs(vUv.x-.5),abs(vUv.y-.5));
        col=mix(col,uFoam,smoothstep(.45,.5,edge)*.65);
        gl_FragColor=vec4(col,.82);
      }
    `
  })
}

// Custom GLSL Shader Whirlpool Vortex Disc!
function createVortexShader(){
  return new T.ShaderMaterial({
    transparent:true,
    side:T.DoubleSide,
    uniforms:{
      uTime:{value:0},
      uCalm:{value:0}
    },
    vertexShader:`
      varying vec2 vUv;
      void main(){
        vUv=uv*2.0-1.0;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }
    `,
    fragmentShader:`
      uniform float uTime;
      uniform float uCalm;
      varying vec2 vUv;
      void main(){
        float r=length(vUv);
        if(r>1.0)discard;
        float ang=atan(vUv.y,vUv.x);
        float spin=mix(4.6,.7,uCalm);
        float spiral=sin(ang*5.0+r*14.0-uTime*spin);
        vec3 dark=mix(vec3(.07,.35,.58),vec3(.22,.68,.84),uCalm);
        vec3 bright=vec3(.78,.97,1.0);
        vec3 col=mix(dark,bright,smoothstep(.15,.85,spiral*.5+.5)*(1.0-r*.25));
        // Dark center drain core
        col=mix(vec3(.03,.14,.28),col,smoothstep(.12,.38,r));
        float alpha=smoothstep(1.0,.86,r)*.92;
        gl_FragColor=vec4(col,alpha);
      }
    `
  })
}

export function buildBathWorld(scene){
  const solids=[]
  const hooks=[]
  const bubbleLifts=[]
  const pearls=[]
  const bathBombs=[]
  const latches=[]

  function addSolid(x,z,w,d,h,low=0,tag=''){
    const box=new T.Box3(
      new T.Vector3(x-w/2,low,z-d/2),
      new T.Vector3(x+w/2,h,z+d/2)
    )
    box.tag=tag
    solids.push(box)
    return box
  }

  // ===== Atmosphere & Spa Lighting =====
  const spaBg=new T.Color(0x1f5373)
  const sunsetBg=new T.Color(0x524678)
  scene.background=spaBg.clone()
  scene.fog=new T.FogExp2(0x276285,.0092)

  const hemi=new T.HemisphereLight(0xe8fbff,0xffd8c8,1.5)
  scene.add(hemi)

  const skylight=new T.DirectionalLight(0xfff5e0,1.65)
  skylight.position.set(16,30,14)
  skylight.castShadow=true
  skylight.shadow.mapSize.set(2048,2048)
  Object.assign(skylight.shadow.camera,{left:-32,right:32,top:30,bottom:-30,far:90})
  skylight.shadow.normalBias=.03
  skylight.shadow.bias=-.0002
  scene.add(skylight)

  const vanityLight=new T.PointLight(0xffe5b0,105,30,1.45)
  vanityLight.position.set(4,7.5,21)
  scene.add(vanityLight)

  const tubGlow=new T.PointLight(0x7beeff,110,34,1.35)
  tubGlow.position.set(-8,10,1)
  scene.add(tubGlow)

  const whirlLight=new T.PointLight(0x6ad4ff,120,34,1.35)
  whirlLight.position.set(-9,11,-18.6)
  scene.add(whirlLight)

  // ===== Pastel Mosaic Bathroom Shell (54 x 52) =====
  // Mosaic ceramic floor
  for(let i=0;i<26;i++){
    B(scene,[0xe6f8fc,0xd8f3f8,0xf2fcff][i%3],0,-.12,i*2-25,54,.24,1.98,.01).castShadow=false
  }
  for(let gx=-24;gx<=24;gx+=4){
    B(scene,0xb4e2ed,gx,.01,0,.07,.02,50,0).castShadow=false
  }

  // Tiled bathroom walls with pastel border strips
  const wallDefs=[
    [0,14,-26,54,28,0],
    [0,14,26,54,28,PI],
    [-27,14,0,52,28,PI/2],
    [27,14,0,52,28,-PI/2]
  ]
  for(const [x,y,z,w,h,ry] of wallDefs){
    const wg=G(scene,x,0,z)
    wg.rotation.y=ry
    B(wg,0x357599,0,y,-.22,w,h,.44,0).castShadow=false
    B(wg,0x7fcce0,0,3.4,.05,w,6.8,.16,0).castShadow=false
    B(wg,0xffe8b8,0,6.9,.14,w,.35,.28,.06).castShadow=false
  }

  // Frosted Skylight Window on Back Wall (z = -25.6)
  makePanel(scene,-2,17.5,-25.6,34,10.5,c=>{
    const grad=c.createLinearGradient(0,0,0,512)
    grad.addColorStop(0,'#2b6d96')
    grad.addColorStop(.55,'#72c9de')
    grad.addColorStop(1,'#ffd9bd')
    c.fillStyle=grad
    c.fillRect(0,0,512,512)
    // Frosted window panes + glowing sun/moon orb
    c.fillStyle='rgba(255,248,225,0.45)'
    c.beginPath();c.arc(360,150,76,0,PI*2);c.fill()
    c.strokeStyle='rgba(255,255,255,0.45)';c.lineWidth=14
    for(let x=128;x<512;x+=128){c.beginPath();c.moveTo(x,0);c.lineTo(x,512);c.stroke()}
    c.beginPath();c.moveTo(0,256);c.lineTo(512,256);c.stroke()
    // Soap bubbles painted in steam
    for(let i=0;i<24;i++){
      c.strokeStyle='rgba(255,255,255,0.5)';c.lineWidth=4
      c.beginPath();c.arc((i*89)%512,(i*73)%460,12+(i%4)*7,0,PI*2);c.stroke()
    }
  })

  // Ambient drifting Soap Bubbles across the bathroom!
  const ambientBubbles=[]
  const bubMat=new T.MeshStandardMaterial({
    color:0xdbf9ff,emissive:0x66c6f0,emissiveIntensity:.45,
    transparent:true,opacity:.45,roughness:.08
  })
  for(let i=0;i<36;i++){
    const bx=(Math.random()-.5)*46,by=1+Math.random()*19,bz=(Math.random()-.5)*44
    const r=.22+Math.random()*.32
    const m=O(scene,bubMat,bx,by,bz,r)
    m.castShadow=false
    ambientBubbles.push({mesh:m,x:bx,y:by,z:bz,sp:.55+Math.random()*.8,ph:Math.random()*6.28})
  }

  // ===== SPAWN PLAZA: Cozy Bathmat, Mirror, Hairdryer, Soap, Toothbrush Xylophone, Puddle =====
  makePanel(scene,0,.025,19.8,14,7.5,c=>{
    c.fillStyle='#ff9cb0';c.fillRect(0,0,512,512)
    c.fillStyle='#ffe7c4'
    for(let y=36;y<512;y+=76)c.fillRect(24,y,464,28)
    c.strokeStyle='#fff7e8';c.lineWidth=16;c.strokeRect(18,18,476,476)
  },0,-PI/2).mesh.receiveShadow=true

  // Little Sailor Duck Pal (小鸭子 · 嘎嘎)
  const duckPal=buildDuckPal(scene)
  duckPal.root.position.set(-3.2,0,18.8)
  duckPal.root.rotation.y=.5

  // Shallow Splash Puddle (get wet anytime near spawn/heavy plate!)
  const puddle=D(scene,new T.MeshStandardMaterial({
    color:0x6fe3ff,emissive:0x2282ad,emissiveIntensity:.25,transparent:true,opacity:.78,roughness:.08
  }),-6.8,.04,17.5,2.1,.06)
  puddle.castShadow=false

  // Heavy Wet-Plush Pressure Plate #1 at (-9.5, 0, 17.5)
  const gatePlate=G(scene,-9.5,0,17.5)
  D(gatePlate,0x9aaec2,0,.12,0,1.55,.24)
  const gatePadMat=new T.MeshStandardMaterial({color:0xf2b544,emissive:0x8a5210,emissiveIntensity:.4})
  const gatePad=D(gatePlate,gatePadMat,0,.32,0,1.25,.24)
  // Towel Shortcut Bridge raised by Heavy Plate #1
  const towelBridge=B(scene,0xffb5c8,-11.8,.95,14.8,3.6,.42,3.4,.14)
  towelBridge.visible=false
  const towelBridgeSolid=addSolid(-11.8,14.8,3.6,3.4,1.16,0,'towelBridge')
  towelBridgeSolid.min.set(999,999,999);towelBridgeSolid.max.set(999,999,999)

  // Easter Egg 1: Foggy Bathroom Mirror at (6.5, 0, 24.4)
  const mirrorGroup=G(scene,6.5,0,24.4)
  B(mirrorGroup,0xffe4b8,0,2.8,0,4.8,4.2,.36,.12)
  const mirrorCanvas=document.createElement('canvas')
  mirrorCanvas.width=512;mirrorCanvas.height=512
  const mCtx=mirrorCanvas.getContext('2d')
  const mirrorTex=new T.CanvasTexture(mirrorCanvas)
  mirrorTex.colorSpace=T.SRGBColorSpace
  const mirrorPlane=new T.Mesh(
    new T.PlaneGeometry(4.1,3.5),
    new T.MeshBasicMaterial({map:mirrorTex,side:T.DoubleSide})
  )
  mirrorPlane.position.set(0,2.8,-.22)
  mirrorPlane.rotation.y=PI
  mirrorGroup.add(mirrorPlane)
  function drawMirror(mode){
    mCtx.fillStyle=mode==='fog'?'#c7e4f0':'#a8e4fa'
    mCtx.fillRect(0,0,512,512)
    if(mode==='fog'){
      mCtx.fillStyle='rgba(255,255,255,0.62)'
      for(let i=0;i<16;i++){
        mCtx.beginPath();mCtx.arc(40+(i*79)%440,60+(i*97)%400,68,0,PI*2);mCtx.fill()
      }
      mCtx.fillStyle='#4c768c';mCtx.font='bold 54px sans-serif';mCtx.textAlign='center'
      mCtx.fillText('起雾的镜子',256,272)
    }else{
      // Cute funny face reflection of Mengmeng!
      mCtx.fillStyle='#b88360'
      mCtx.beginPath();mCtx.arc(170,150,50,0,PI*2);mCtx.fill()
      mCtx.beginPath();mCtx.arc(342,150,50,0,PI*2);mCtx.fill()
      mCtx.beginPath();mCtx.arc(256,265,128,0,PI*2);mCtx.fill()
      mCtx.fillStyle='#e2b382'
      mCtx.beginPath();mCtx.ellipse(256,305,64,46,0,0,PI*2);mCtx.fill()
      // Winking funny eyes!
      mCtx.fillStyle='#241b24'
      mCtx.beginPath();mCtx.arc(204,245,18,0,PI*2);mCtx.fill()
      mCtx.strokeStyle='#241b24';mCtx.lineWidth=14
      mCtx.beginPath();mCtx.moveTo(286,232);mCtx.lineTo(324,248);mCtx.lineTo(286,262);mCtx.stroke()
      // Silly pink tongue!
      mCtx.fillStyle='#ff6b8b'
      mCtx.beginPath();mCtx.ellipse(256,348,26,32,0,0,PI*2);mCtx.fill()
      mCtx.fillStyle='#2b5e80';mCtx.font='bold 42px sans-serif';mCtx.textAlign='center'
      mCtx.fillText('略略略~ 鬼脸成功！',256,465)
    }
    mirrorTex.needsUpdate=true
  }
  drawMirror('fog')
  addSolid(6.5,24.4,4.8,.8,5.0)

  // Easter Egg 2: Toothbrush Xylophone at (11.8, 0, 21.6)
  const xyloGroup=G(scene,11.8,0,21.6)
  D(xyloGroup,0xfff3de,0,.95,0,1.25,1.9)
  const brushColors=[0xff6e8a,0xffb85c,0xffe46b,0x7ce6b4,0x7bc8ff]
  const brushes=[]
  for(let i=0;i<5;i++){
    const bg=G(xyloGroup,(i-2)*.42,2.05,sin(i)*.25)
    bg.rotation.z=(i-2)*-.12
    B(bg,brushColors[i],0,.4,0,.22,1.6,.18,.05)
    B(bg,0xffffff,0,1.15,.14,.24,.45,.22,.04)
    brushes.push(bg)
  }
  addSolid(11.8,21.6,2.5,2.5,2.2)

  // Easter Egg 3: Giant Pink Hairdryer Blow-Dry Station at (16.2, 0, 17.5)
  const dryerGroup=G(scene,16.2,0,17.5)
  B(dryerGroup,0xff85a8,0,1.1,0,.7,2.2,.7,.18) // handle
  const nozzle=G(dryerGroup,0,2.2,0)
  nozzle.rotation.z=PI/2
  D(nozzle,0xff9cb8,0,0,0,.78,2.2)
  D(nozzle,0xffe6b0,0,1.15,0,.62,.3) // nozzle tip pointing -X!
  // Warm blowing airflow rings floating from x=15.0 -> 11.4
  const airRings=[]
  for(let i=0;i<5;i++){
    const ar=new T.Mesh(
      new T.TorusGeometry(.52+i*.16,.06,8,24),
      glowMat(0xffe796,.65)
    )
    ar.rotation.y=PI/2
    ar.position.set(14.8-i*.85,1.65,17.5)
    scene.add(ar)
    airRings.push({mesh:ar,t:i/5})
  }
  addSolid(16.2,17.5,2.2,1.8,2.8)

  // Easter Egg 4: Giant Slippery Pink Soap Bar at (-2.5, 0, 14.2)
  const soapBar=G(scene,-2.5,0,14.2)
  B(soapBar,0xffb3cb,0,.28,0,2.6,.56,1.65,.26)
  B(soapBar,0xffe4ee,0,.58,0,1.8,.08,1.0,.04)

  // ===== ZONE 16: FIRST DROP — GIANT CHROME FAUCET & VALVES =====
  // Raised Faucet Terrace at (-16.0, 0 -> 1.8, 13.8 -> 19.0)
  B(scene,0xdff7ff,-16.0,.9,16.4,7.6,1.8,5.2,.18)
  addSolid(-16.0,16.4,7.6,5.2,1.8)
  // Steps up onto Faucet Terrace from Bathmat
  B(scene,0xbcecf7,-11.0,.45,18.2,2.4,.9,2.8,.14)
  addSolid(-11.0,18.2,2.4,2.8,.9)

  // Giant Chrome Bathtub Faucet overhanging Tub at (-16.0, 1.8, 12.8)
  const faucet=G(scene,-16.0,1.8,12.8)
  D(faucet,0xdbe6f0,0,1.5,.6,.65,3.0)
  B(faucet,0xe8f2fa,0,2.85,-.6,1.15,.95,2.8,.35)
  D(faucet,0xc8d8e6,0,2.35,-1.7,.48,.55)
  // Animated pouring faucet waterfall stream
  const faucetStream=D(faucet,glowMat(0x88f2ff,.72),0,.6,-1.7,.38,3.6)
  faucetStream.castShadow=false
  faucetStream.visible=false
  addSolid(-16.0,13.4,1.8,1.8,4.6,1.8)

  function makeFaucetKnob(x,y,z,col,label){
    const kg=G(scene,x,y,z)
    D(kg,0xcfdde8,0,.6,0,.32,1.2)
    const wheel=new T.Mesh(
      new T.TorusGeometry(.72,.13,10,24),
      new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.4})
    )
    wheel.position.set(0,1.3,0)
    kg.add(wheel)
    B(kg,col,0,1.3,0,1.3,.15,.15,.04)
    B(kg,col,0,1.3,0,.15,1.3,.15,.04)
    makePanel(kg,0,2.35,0,2.0,.95,c=>{
      c.fillStyle='#14324a';c.fillRect(0,0,512,512)
      c.strokeStyle='#ffe18c';c.lineWidth=22;c.strokeRect(18,18,476,476)
      c.fillStyle='#fff7de';c.font='bold 88px sans-serif';c.textAlign='center'
      c.fillText(label,256,295)
    })
    addSolid(x,z,1.2,1.2,y+2.2,y)
    return {group:kg,wheel}
  }
  const upKnob=makeFaucetKnob(-13.2,1.8,14.2,0x49c9ff,'放水 ↑')
  const downKnob=makeFaucetKnob(-18.8,1.8,14.2,0xff8266,'排水 ↓')

  // ===== ZONE 17: SS RUBBER DUCK — GIANT BATHTUB OCEAN =====
  const tub={minX:-22.4,maxX:6.4,minZ:-10.4,maxZ:11.4}
  // Porcelain bathtub rim walls
  B(scene,0xfffdf8,-8.0,.7,11.8,29.6,1.4,.9,.24) // South rim
  B(scene,0xfffdf8,-8.0,.7,-10.8,29.6,1.4,.9,.24) // North rim
  B(scene,0xfffdf8,-22.8,.7,.5,.9,1.4,23.2,.24) // West rim
  B(scene,0xfffdf8,6.8,.7,.5,.9,1.4,23.2,.24) // East rim
  addSolid(-8.0,11.8,29.6,.9,1.4)
  addSolid(-22.8,.5,.9,23.2,1.4)
  addSolid(6.8,.5,.9,23.2,1.4)
  // Step-over entry stairs into tub at South-East (2.4, 0, 12.6)
  B(scene,0xffdf99,2.4,.55,12.9,3.2,1.1,1.8,.16)
  addSolid(2.4,12.9,3.2,1.8,1.1)

  // Custom GLSL Shader Water Mesh inside the Giant Bathtub!
  const waterMat=createWaterShader()
  const waterGeo=new T.PlaneGeometry(28.8,21.8,40,32)
  waterGeo.rotateX(-PI/2)
  const waterMesh=new T.Mesh(waterGeo,waterMat)
  waterMesh.position.set(-8.0,.75,.5)
  scene.add(waterMesh)

  // Low-water Sponge Reef Island (-15.0, 0, 5.2, topY = 1.2)
  B(scene,0xffe478,-15.0,.6,5.2,3.8,1.2,3.6,.24)
  addSolid(-15.0,5.2,3.8,3.6,1.2)

  // Mid-water Shampoo Lighthouse Pier (-19.8, 0, -4.5, topY = 2.8)
  B(scene,0x9ef0d6,-19.8,1.4,-4.5,4.2,2.8,4.6,.2)
  D(scene,0x64d6b5,-21.0,4.6,-5.8,1.1,3.6) // Giant Mint Shampoo Lighthouse!
  D(scene,0xffffff,-21.0,6.65,-5.8,.85,.6)
  addSolid(-19.8,-4.5,4.2,4.6,2.8)

  // High-water Bath Caddy Shelf (-16.2, 0, -10.2, topY = 4.75) — holds Hidden Family Photo!
  B(scene,0xe0ab72,-16.2,2.38,-10.2,6.2,4.75,3.2,.18)
  addSolid(-16.2,-10.2,6.2,3.2,4.75)
  // Rolled pastel towels beside photo
  D(scene,0xffb5c8,-18.2,5.15,-10.4,.42,1.9).rotation.x=PI/2
  D(scene,0xa6e8f5,-17.3,5.15,-10.4,.42,1.9).rotation.x=PI/2

  const photoFrame=G(scene,-15.2,5.55,-10.2)
  B(photoFrame,0xffd07a,0,0,0,1.6,1.25,.16,.06)
  makePanel(photoFrame,0,0,.1,1.34,1.0,c=>{
    c.fillStyle='#dff8ff';c.fillRect(0,0,512,512)
    c.fillStyle='#8ee2f8';c.fillRect(24,24,464,464)
    // Cute bubble bath illustration of Mengmeng, Baby Bear & Rubber Duck
    const pals=[[135,300,'#b88360',46],[255,280,'#ffd84a',48],[375,310,'#d99a5f',38]]
    for(const [bx,by,col,r] of pals){
      c.fillStyle=col;c.beginPath();c.arc(bx,by,r,0,PI*2);c.fill()
      c.fillStyle='#241c28'
      c.beginPath();c.arc(bx-11,by-4,5,0,PI*2);c.fill()
      c.beginPath();c.arc(bx+11,by-4,5,0,PI*2);c.fill()
    }
    c.fillStyle='rgba(255,255,255,0.75)'
    for(let i=0;i<10;i++){c.beginPath();c.arc(60+i*44,370+sin(i)*18,22,0,PI*2);c.fill()}
    c.fillStyle='#19678a';c.font='bold 46px sans-serif';c.textAlign='center'
    c.fillText('♥ 泡泡浴大合影 ♥',256,112)
  })

  // Rideable Giant Rubber Duck Ship (小黄鸭号)!
  const duckBoat=G(scene,-4.5,.75,7.2)
  O(duckBoat,0xffd942,0,.42,0,1.65,.88,2.15)
  // Cozy red life-ring cockpit seat on back
  const cockpit=new T.Mesh(
    new T.TorusGeometry(.95,.22,10,28),
    new T.MeshStandardMaterial({color:0xf25764})
  )
  cockpit.rotation.x=PI/2
  cockpit.position.set(0,.92,-.1)
  duckBoat.add(cockpit)
  // Duck Ship Head & Orange Bill at prow (+Z)
  O(duckBoat,0xffe054,0,1.52,1.35,.82,.76,.8)
  O(duckBoat,0xff7f24,0,1.38,2.12,.5,.2,.46)
  for(const s of [-1,1]){
    O(duckBoat,0x1d1a24,s*.34,1.65,2.0,.12,.14,.07)
    O(duckBoat,0xffffff,s*.34-.03,1.69,2.06,.04)
    // Side wing pontoons
    O(duckBoat,0xffc726,s*1.58,.52,-.15,.32,.42,1.15)
  }
  // Cute mini sailor hat on the giant duck ship!
  D(duckBoat,0xffffff,0,2.28,1.35,.48,.22)
  D(duckBoat,0x2a6dc7,0,2.15,1.35,.55,.1)

  // ===== ZONE 18: BUBBLE ELEVATOR TOWER (泡泡升降机 — East Side) =====
  // Lower Soap Deck (13.2, 0, 8.8, topY = 2.2) + Stairs from Bathmat
  B(scene,0xc7f2f8,13.2,1.1,8.8,8.4,2.2,6.4,.18)
  addSolid(13.2,8.8,8.4,6.4,2.2)
  B(scene,0xffe0b5,11.0,.55,13.0,3.6,1.1,2.2,.14)
  addSolid(11.0,13.0,3.6,2.2,1.1)

  // East Bubble Pier adjoining Tub (8.6, 0, 2.2, topY = 2.7)
  B(scene,0xb8edf7,8.8,1.35,2.2,3.8,2.7,5.2,.18)
  addSolid(8.8,2.2,3.8,5.2,2.7)
  // Extra convenient water-level toggle valve on the East Pier!
  const eastUpKnob=makeFaucetKnob(9.5,2.7,3.8,0x49c9ff,'调水位')

  // Mid Towel Balcony (19.6, 0, 1.5, topY = 6.2)
  B(scene,0xffd1de,19.6,3.1,1.5,6.8,6.2,5.6,.22)
  addSolid(19.6,1.5,6.8,5.6,6.2)

  // Upper Showerhead Deck (19.2, 0, -14.8, topY = 11.0)
  B(scene,0xdcf6ff,19.2,5.5,-14.8,8.4,11.0,9.6,.24)
  addSolid(19.2,-14.8,8.4,9.6,11.0)
  // Giant Decorative Chrome Rain Showerhead above deck!
  const shower=G(scene,22.4,11.0,-16.0)
  D(shower,0xdbe6f0,0,4.5,0,.35,9.0)
  B(shower,0xdbe6f0,-1.8,8.8,0,4.0,.42,.42,.12)
  const showerHead=D(shower,0xeaf4fc,-3.5,8.3,0,1.65,.42)
  showerHead.rotation.z=.22

  // 3 Giant Iridescent Soap Bubble Elevators (泡泡升降机)!
  function addBubbleLift(x,z,minY,maxY,restY){
    const node=G(scene,x,restY,z)
    const mat=new T.MeshStandardMaterial({
      color:0xbef5ff,emissive:0x57b5eb,emissiveIntensity:.55,
      transparent:true,opacity:.48,roughness:.06
    })
    const shell=O(node,mat,0,0,0,1.72)
    shell.castShadow=false
    const rim=new T.Mesh(new T.TorusGeometry(1.62,.07,8,32),glowMat(0xfff0ff,.8))
    rim.rotation.x=PI/2
    node.add(rim)
    // Glowing soap column ring on floor
    const base=new T.Mesh(new T.TorusGeometry(1.45,.1,8,28),glowMat(0x9ef4ff,.75))
    base.rotation.x=PI/2
    base.position.set(x,minY+.06,z)
    scene.add(base)
    bubbleLifts.push({
      x,z,y:restY,baseX:x,baseZ:z,minY,maxY,restY,r:1.72,node,rim,occupied:false
    })
  }
  addBubbleLift(13.2,4.4,2.2,7.6,3.5)
  addBubbleLift(16.6,-2.6,1.2,11.8,5.6)
  addBubbleLift(20.6,-7.2,6.2,12.2,7.8)

  // ===== ZONE 19: DRAINPIPE FLUME WATERSLIDE (下水道漂流!) =====
  // Launch Arch at (15.0, 11.0, -16.2)
  const slideArch=G(scene,15.0,11.0,-16.2)
  B(slideArch,0x58c4e8,0,2.2,-2.9,.55,4.4,.55,.12)
  B(slideArch,0x58c4e8,0,2.2,2.9,.55,4.4,.55,.12)
  B(slideArch,0xffe084,0,4.3,0,.7,1.1,6.4,.18)
  makePanel(slideArch,-.38,4.3,0,5.2,.85,c=>{
    c.fillStyle='#72e5ff';c.fillRect(0,0,512,512)
    c.fillStyle='#134866';c.font='bold 92px sans-serif';c.textAlign='center'
    c.fillText('水道漂流滑梯 ▶',256,305)
  },-PI/2)

  function flumeSurfaceAt(x,z){
    if(x<-2.0||x>15.2||z<-19.2||z>-13.2)return null
    const u=clamp((x-(-1.8))/(15.0-(-1.8)),0,1)
    let y=3.2+u*(11.0-3.2)
    // Smooth bouncy water-wave jump around x = 6.6
    const d=(x-6.6)/2.0
    y+=Math.exp(-d*d)*.82
    return {y,u}
  }

  const flumeSegs=18
  for(let i=0;i<flumeSegs;i++){
    const x0=15.0-(i/flumeSegs)*16.8
    const x1=15.0-((i+1)/flumeSegs)*16.8
    const xm=(x0+x1)/2
    const y0=flumeSurfaceAt(x0,-16.2).y
    const y1=flumeSurfaceAt(x1,-16.2).y
    const ym=(y0+y1)/2
    const dx=x0-x1,dy=y0-y1
    const len=hypot(dx,dy)+.12
    const ang=Math.atan2(dy,dx)
    const seg=B(scene,i%2?0x57d6f2:0x7ae6fc,xm,ym-.32,-16.2,len,.62,6.0,.12)
    seg.rotation.z=ang
    for(const rz of [-19.1,-13.3]){
      const rail=B(scene,0xfff6e5,xm,ym+.45,rz,len,.78,.36,.1)
      rail.rotation.z=ang
    }
  }
  addSolid(6.6,-19.3,17.2,.6,13.5,2.8,'flumeRail')
  addSolid(6.6,-13.1,17.2,.6,13.5,2.8,'flumeRail')

  // Glowing Water Hoops along flume
  for(const hx of [11.6,7.0,2.2]){
    const hy=flumeSurfaceAt(hx,-16.2).y+1.7
    const hoop=new T.Mesh(new T.TorusGeometry(2.1,.11,10,32),glowMat(0xffe785,.88))
    hoop.position.set(hx,hy,-16.2)
    hoop.rotation.y=PI/2
    scene.add(hoop)
  }

  // 3 Rolling Fizzy Bath Bombs tumbling down the waterslide!
  const bombCols=[0xff8ab5,0xc79bff,0x7ceec2]
  const bombLanes=[-17.7,-16.2,-14.7]
  for(let i=0;i<3;i++){
    const node=G(scene,14.5,12,bombLanes[i])
    O(node,bombCols[i],0,0,0,1.02)
    const ring=new T.Mesh(new T.TorusGeometry(1.03,.1,8,24),glowMat(0xffffff,.85))
    node.add(ring)
    bathBombs.push({node,x:14.6-i*5.4,z:bombLanes[i],speed:5.4+i*.45,r:1.02,laneIdx:i})
  }

  // ===== ZONE 20: GIANT WHIRLPOOL RESCUE ARENA (巨大的漩涡!) =====
  const arena={x:-9.0,y:3.2,z:-18.6}
  // Elevated Whirlpool Overlook Deck (x ∈ [-18.5, 0.5], z ∈ [-25.0, -12.0], topY = 3.2)
  B(scene,0xd6f4fc,-9.0,1.6,-18.5,19.0,3.2,13.0,.24)
  addSolid(-9.0,-18.5,19.0,13.0,3.2,0,'whirlDeck')

  // Smooth Tile Ramp from Mid Tub Pier (-4.2, 1.4, -10.8) / West Tub (-19.8, 2.8, -4.5) to Whirlpool Deck
  B(scene,0x9be6f5,-19.8,1.5,-8.8,4.0,3.0,4.2,.18)
  addSolid(-19.8,-8.8,4.0,4.2,3.0)

  // Swirling Whirlpool Shader Disc in center of arena
  const vortexMat=createVortexShader()
  const vortexMesh=new T.Mesh(new T.CircleGeometry(5.6,48),vortexMat)
  vortexMesh.rotation.x=-PI/2
  vortexMesh.position.set(arena.x,arena.y+.05,arena.z)
  scene.add(vortexMesh)

  // Floating Pink Sponge Raft carrying Baby Bear in center of whirlpool!
  const spongeRaft=G(scene,arena.x,arena.y+.24,arena.z)
  B(spongeRaft,0xff9cb8,0,0,0,2.2,.36,2.2,.14)

  // Giant Rubber Drain Stopper suspended above whirlpool on golden chain
  const stopperGroup=G(scene,arena.x,arena.y+4.6,arena.z)
  D(stopperGroup,0x333c4d,0,0,0,1.55,.55)
  const stopperRing=new T.Mesh(
    new T.TorusGeometry(.55,.11,10,24),
    new T.MeshStandardMaterial({color:0xffd85c,emissive:0xc98b18,emissiveIntensity:.7})
  )
  stopperRing.position.y=.52
  stopperGroup.add(stopperRing)

  // 3 Heavy Brass Drain Latches around the Whirlpool Rim (press while Wet OR yank with F!)
  const latchCoords=[
    [-15.2,-18.6],
    [-9.0,-23.6],
    [-2.8,-18.6]
  ]
  for(let i=0;i<3;i++){
    const [lx,lz]=latchCoords[i]
    const node=G(scene,lx,arena.y,lz)
    D(node,0x8aa2b8,0,.12,0,1.5,.24)
    const padMat=new T.MeshStandardMaterial({color:0xffc14d,emissive:0xa66314,emissiveIntensity:.55})
    const pad=D(node,padMat,0,.32,0,1.18,.24)
    // Glowing brass chain linking latch to center stopper
    const beam=D(scene,glowMat(0xffd970,.68),0,0,0,.09,1)
    beam.castShadow=false
    const aPos=new T.Vector3(lx,arena.y+.8,lz)
    const bPos=new T.Vector3(arena.x,arena.y+4.6,arena.z)
    beam.position.lerpVectors(aPos,bPos,.5)
    beam.scale.y=aPos.distanceTo(bPos)
    beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),bPos.clone().sub(aPos).normalize())
    latches.push({id:i,x:lx,z:lz,pos:aPos,node,pad,padMat,beam,opened:false})
  }

  // ===== 3 COLLECTIBLE OCEAN PEARLS (海洋珍珠) =====
  const pearlCoords=[
    [-15.0,2.2,5.2,'海绵礁岛的海洋珍珠'],
    [16.6,8.0,-2.6,'泡泡塔云端的海洋珍珠'],
    [5.4,8.6,-16.2,'下水道滑梯的海洋珍珠']
  ]
  for(let i=0;i<pearlCoords.length;i++){
    const [px,py,pz,label]=pearlCoords[i]
    const node=G(scene,px,py,pz)
    const mat=new T.MeshStandardMaterial({color:0xfff7e5,emissive:0xffc478,emissiveIntensity:.85,roughness:.1})
    O(node,mat,0,0,0,.46).castShadow=false
    const aura=O(node,glowMat(0x9ef4ff,.32),0,0,0,.84)
    aura.castShadow=false
    pearls.push({id:i,x:px,y:py,z:pz,baseY:py,label,node,collected:false})
  }

  // ===== GRAPPLE HOOKS (魔法帽绳挂钩) =====
  function addHook(id,x,y,z,kind='swing',label='帽绳摆荡',radius=9.5){
    const node=G(scene,x,y,z)
    O(node,glowMat(0xffe885),0,0,0,.3).castShadow=false
    const ring=new T.Mesh(
      new T.TorusGeometry(.55,.08,8,24),
      glowMat(kind==='boss'?0xff96c8:kind==='water'?0x7ae8ff:kind==='latch'?0xffd266:0x9cf8ff,.94)
    )
    node.add(ring)
    hooks.push({id,pos:new T.Vector3(x,y,z),node,ring,active:true,kind,label,radius})
  }
  addHook('water-up',-13.2,3.4,14.2,'waterUp','拉动水龙头放水升高水位',9.0)
  addHook('water-down',-18.8,3.4,14.2,'waterDown','拉动排水阀降低水位',9.0)
  addHook('east-water',9.5,4.3,3.8,'waterCycle','切换浴缸水位 (低/中/高)',9.0)
  addHook('caddy-swing',-16.2,6.4,-8.2,'swing','荡上浴缸高处毛巾架',9.8)
  addHook('shower-swing',18.2,12.2,-9.6,'swing','飞上花洒漂流台',11.0)
  latches.forEach((l,i)=>{
    addHook('latch-'+i,l.x,arena.y+1.2,l.z,'latch','用帽绳扯开黄铜排水锁扣！',9.5)
  })
  addHook('boss-stopper',arena.x,arena.y+4.6,arena.z,'boss','拉下橡胶塞堵住大漩涡救出宝宝熊！',11.0)
  hooks.at(-1).active=false

  // ===== World State & Dynamic Water Level =====
  const waterLevels=[.75,2.65,4.65]
  let waterIdx=0
  let waterY=waterLevels[0]
  let pouringTimer=0
  let gatePlatePressed=false
  let mirrorClean=false
  let whirlpoolPlugged=false

  function setWaterLevel(idx){
    const next=clamp(idx,0,2)
    if(next!==waterIdx){
      if(next>waterIdx)pouringTimer=2.2
      waterIdx=next
    }
    return waterIdx
  }
  function setGatePlatePressed(v){
    gatePlatePressed=v
    towelBridge.visible=v
    if(v){
      gatePad.position.y=.18
      gatePadMat.color.set(0x6be8a8)
      gatePadMat.emissive.set(0x1f8a52)
      towelBridgeSolid.min.set(-13.6,0,13.1)
      towelBridgeSolid.max.set(-10.0,1.16,16.5)
    }
  }
  function setMirrorClean(){
    mirrorClean=true
    drawMirror('funny')
  }
  function setWhirlpoolPlugged(){
    whirlpoolPlugged=true
    latches.forEach(l=>{l.opened=true;l.beam.visible=false;l.pad.position.y=.18;l.padMat.color.set(0x6be8a8)})
    hooks.filter(h=>h.kind==='latch'||h.kind==='boss').forEach(h=>h.active=false)
  }

  function updateWorld(time,dt,xyloPlaying){
    // Smooth water level transition & shader time
    const targetWater=waterLevels[waterIdx]
    waterY=T.MathUtils.damp(waterY,targetWater,2.6,dt)
    waterMesh.position.y=waterY
    waterMat.uniforms.uTime.value=time

    // Faucet pouring stream
    if(pouringTimer>0)pouringTimer=max(0,pouringTimer-dt)
    faucetStream.visible=pouringTimer>0
    if(pouringTimer>0){
      faucetStream.scale.set(1+.12*sin(time*18),1,1+.12*cos(time*18))
      upKnob.wheel.rotation.z+=dt*6
    }

    // Vortex shader & stopper height
    vortexMat.uniforms.uTime.value=time
    vortexMat.uniforms.uCalm.value=T.MathUtils.damp(vortexMat.uniforms.uCalm.value,whirlpoolPlugged?1:0,2.5,dt)
    const targetStopperY=whirlpoolPlugged?arena.y+.28:arena.y+4.6+sin(time*2.2)*.2
    stopperGroup.position.y=T.MathUtils.damp(stopperGroup.position.y,targetStopperY,6,dt)
    stopperGroup.rotation.y=whirlpoolPlugged?0:time*1.2

    // Sponge raft bobbing in whirlpool
    spongeRaft.position.y=arena.y+.26+sin(time*3.5)*.08
    if(!whirlpoolPlugged)spongeRaft.rotation.y+=dt*1.9

    // Latches & Boss hook state
    let remainingLatches=0
    for(const l of latches){
      const h=hooks.find(k=>k.id==='latch-'+l.id)
      if(l.opened){
        l.beam.visible=false
        l.pad.position.y=.18
        l.padMat.color.set(0x6be8a8)
        l.padMat.emissive.set(0x1c8a56)
        if(h)h.active=false
      }else{
        remainingLatches++
        if(h)h.active=true
      }
    }
    const bh=hooks.find(h=>h.id==='boss-stopper')
    if(bh)bh.active=!whirlpoolPlugged&&remainingLatches===0

    // Sunset sky transition on victory!
    const targetBg=whirlpoolPlugged?sunsetBg:spaBg
    scene.background.lerp(targetBg,1-Math.exp(-2.8*dt))
    scene.fog.color.copy(scene.background)

    // Ambient soap bubbles drifting up
    for(const b of ambientBubbles){
      b.y+=dt*b.sp
      if(b.y>21)b.y=1
      b.mesh.position.set(b.x+sin(time*1.4+b.ph)*.6,b.y,b.z+cos(time*1.1+b.ph)*.6)
    }

    // Hairdryer blowing air rings
    for(const ar of airRings){
      ar.t=(ar.t+dt*1.35)%1
      ar.mesh.position.x=15.0-ar.t*4.2
      ar.mesh.scale.setScalar(.6+ar.t*.85)
    }

    // Toothbrush Xylophone dance
    if(xyloPlaying){
      brushes.forEach((b,i)=>{b.position.y=2.05+abs(sin(time*9+i*1.1))*.35})
    }

    // Bubble Elevators gentle hover when unoccupied
    for(const bl of bubbleLifts){
      bl.rim.rotation.z=time*1.8
      if(!bl.occupied){
        bl.x=T.MathUtils.damp(bl.x,bl.baseX,3.5,dt)
        bl.z=T.MathUtils.damp(bl.z,bl.baseZ,3.5,dt)
        bl.y=T.MathUtils.damp(bl.y,bl.restY+sin(time*1.8+bl.baseX)*.45,3.0,dt)
      }
      bl.node.position.set(bl.x,bl.y,bl.z)
    }

    // Rolling Fizzy Bath Bombs on Waterslide Flume
    for(const bb of bathBombs){
      bb.x-=bb.speed*dt
      if(bb.x<-1.8){
        bb.x=14.8
        bb.laneIdx=(bb.laneIdx+1)%3
        bb.z=bombLanes[bb.laneIdx]
      }
      const surf=flumeSurfaceAt(bb.x,bb.z)
      bb.node.position.set(bb.x,surf?surf.y+bb.r:3.8,bb.z)
      bb.node.rotation.z+=dt*5.0
    }

    // Grapple hooks spin
    for(const h of hooks){
      h.node.visible=h.active
      if(h.active){
        h.ring.rotation.y=time*2.2
        h.ring.rotation.x=sin(time*1.7)*.5
      }
    }

    // Ocean Pearls bobbing
    for(const pr of pearls){
      pr.node.visible=!pr.collected
      if(!pr.collected){
        pr.node.position.y=pr.baseY+sin(time*3+pr.id)*.24
        pr.node.rotation.y=time*2.2
      }
    }

    // Hidden photo bob
    if(photoFrame.visible)photoFrame.rotation.y=sin(time*1.4)*.15

    return {waterY,waterIdx,remainingLatches}
  }

  return {
    solids,hooks,bubbleLifts,pearls,bathBombs,latches,
    tub,arena,duckPal,duckBoat,spongeRaft,photoFrame,soapBar,
    flumeSurfaceAt,setWaterLevel,setGatePlatePressed,setMirrorClean,setWhirlpoolPlugged,updateWorld,
    get waterIdx(){return waterIdx},
    get waterY(){return waterY},
    get gatePlatePressed(){return gatePlatePressed},
    get mirrorClean(){return mirrorClean},
    get whirlpoolPlugged(){return whirlpoolPlugged}
  }
}
