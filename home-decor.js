import * as T from 'three'
import {group,box,ball,disc,paint} from './art.js'
import {pieces} from './home-furniture.js'
import {createLayout,size} from './home-layout.js'

const oak=0xc67a3e, cream=0xffedc9, gold=0xffb624, coral=0xee554b
const teal=0x289b9b, navy=0x254065, mint=0x7eddb7, ink=0x382631

function cone(parent,color,x,y,z,r,h){
  const mesh=new T.Mesh(new T.ConeGeometry(r,h,12),new T.MeshStandardMaterial({color}))
  mesh.position.set(x,y,z)
  parent.add(mesh)
}

function wheel(root){
  for(const s of [-1,1])box(root,gold,s*.09,.18,0,.04,.42,.04).rotation.z=s*.44
  const ring=group(root,0,.38,.04)
  for(let i=0;i<8;i++){
    const arm=group(ring)
    arm.rotation.z=i*Math.PI/4
    box(arm,cream,0,.125,0,.021,.25,.021,0)
    box(arm,cream,.088,.213,0,.193,.022,.022,0).rotation.z=-Math.PI/8
    ball(arm,[coral,mint,gold,0x65b1ec][i%4],0,.25,.023,.063)
  }
  ball(ring,gold,0,0,.03,.064)
  return time=>ring.rotation.z=time*.4
}

function carousel(root){
  disc(root,coral,0,.044,0,.255,.088)
  disc(root,gold,0,.281,0,.034,.47)
  cone(root,coral,0,.535,0,.287,.18)
  disc(root,cream,0,.447,0,.276,.045)
  ball(root,gold,0,.635,0,.05)
  const spinner=group(root)
  for(let i=0;i<3;i++){
    const horse=group(spinner)
    horse.rotation.y=i*Math.PI*2/3
    disc(horse,gold,0,.26,.17,.014,.36)
    const color=[mint,cream,0x80ccfa][i]
    ball(horse,color,0,.233,.17,.105,.06,.055)
    ball(horse,color,.081,.29,.17,.053,.073,.05)
  }
  return time=>spinner.rotation.y=time*.79
}

function train(root){
  box(root,teal,-.015,.187,0,.486,.192,.219)
  box(root,coral,-.14,.34,0,.234,.23,.22)
  box(root,cream,-.14,.36,.115,.146,.125,.022)
  box(root,navy,-.14,.469,0,.293,.056,.279)
  disc(root,navy,.14,.33,0,.056,.164)
  ball(root,cream,.154,.47,0,.048)
  ball(root,cream,.101,.552,0,.06)
  for(const x of [-.156,0,.156])disc(root,gold,x,.073,.111,.075,.072).rotation.x=Math.PI/2
}

function car(root){
  box(root,coral,0,.181,0,.572,.178,.25,.08)
  box(root,0x96deed,-.052,.276,0,.31,.194,.219,.08)
  box(root,cream,-.052,.38,0,.215,.045,.201)
  for(const x of [-.168,.168]){
    disc(root,navy,x,.093,.089,.094,.118).rotation.x=Math.PI/2
    disc(root,cream,x,.093,.154,.05,.02).rotation.x=Math.PI/2
  }
  box(root,cream,0,.191,.122,.064,.151,.028)
  ball(root,gold,.27,.193,.056,.048)
}

function slide(root){
  for(const side of [-1,1])box(root,teal,-.196,.26,side*.097,.039,.52,.039)
  for(let i=1;i<5;i++)box(root,teal,-.196,i*.094,0,.024,.04,.179)
  box(root,gold,0,.232,0,.57,.061,.23).rotation.z=-.79
  box(root,gold,.235,.04,0,.145,.063,.23)
  for(const side of [-1,1])box(root,coral,0,.276,side*.113,.572,.072,.033).rotation.z=-.79
}

function trampoline(root){
  for(const x of [-.168,.168])disc(root,teal,x,.076,0,.035,.151)
  disc(root,coral,0,.164,0,.264,.081)
  disc(root,navy,0,.208,0,.208,.02)
  const toy=group(root)
  ball(toy,gold,0,0,0,.11)
  disc(toy,cream,0,0,0,.114,.04)
  return time=>toy.position.y=.316+.233*Math.abs(Math.sin(time*2.5))
}

function balloon(root){
  box(root,oak,0,.063,0,.188,.126,.161)
  for(const s of [-1,1])box(root,cream,s*.082,.177,0,.018,.202,.018).rotation.z=-s*.22
  ball(root,coral,0,.446,0,.218,.25,.201)
  ball(root,gold,0,.446,0,.106,.26,.211)
}

function castle(root){
  box(root,cream,0,.153,0,.493,.306,.211)
  box(root,navy,0,.1,.104,.113,.224,.035,.055)
  for(const x of [-.199,0,.199]){
    const height=x===0?.445:.316
    disc(root,x===0?cream:gold,x,height/2,x===0?-.062:.072,.094,height)
    cone(root,x===0?coral:teal,x,height+.1,x===0?-.062:.072,.134,.218)
  }
}

function duck(root){
  ball(root,gold,-.035,.171,0,.248,.171,.173)
  ball(root,gold,.09,.395,0,.159)
  ball(root,coral,.238,.354,.032,.078,.039,.088)
  ball(root,ink,.146,.417,.143,.027)
  ball(root,0xffcf48,-.119,.189,.124,.137,.076,.058).rotation.z=-.33
}

function coaster(root){
  disc(root,0x49b879,0,.025,0,.24,.05)
  const loop=new T.Mesh(new T.TorusGeometry(.165,.022,8,28),new T.MeshStandardMaterial({color:coral,roughness:.35}))
  loop.position.set(0,.26,0)
  root.add(loop)
  for(const s of [-1,1])box(root,cream,s*.16,.11,0,.028,.22,.028,0)
  const car=group(root,0,.26,0)
  const cart=group(car)
  box(cart,gold,0,.165,0,.1,.06,.07,.015)
  ball(cart,0x38d0ff,0,.185,.04,.022)
  return time=>{car.rotation.z=time*2.2}
}

function rafting(root){
  disc(root,0x2ebde8,0,.03,0,.24,.06)
  const ring=new T.Mesh(new T.TorusGeometry(.14,.045,8,20),new T.MeshStandardMaterial({color:coral,roughness:.38}))
  ring.rotation.x=Math.PI/2
  ring.position.set(0,.12,0)
  const boat=group(root)
  boat.add(ring)
  disc(boat,gold,0,.11,0,.12,.04)
  ball(boat,0xffffff,.16,.07,.06,.045)
  ball(boat,0xffffff,-.15,.08,-.05,.04)
  return time=>{
    boat.position.y=.02*Math.sin(time*3.2)
    boat.rotation.z=.12*Math.sin(time*2.5)
    boat.rotation.y=time*.7
  }
}

function aquarium(root){
  disc(root,navy,0,.04,0,.23,.08)
  const dome=new T.Mesh(
    new T.SphereGeometry(.21,18,12,0,Math.PI*2,0,Math.PI*.52),
    new T.MeshStandardMaterial({color:0x66e0ff,emissive:0x1b7ca8,emissiveIntensity:.45,transparent:true,opacity:.68,roughness:.15})
  )
  dome.position.y=.08
  root.add(dome)
  const fish=group(root,0,.18,0)
  ball(fish,0x45f0ff,.09,0,0,.055,.03,.03)
  ball(fish,0xff8ec4,-.08,.04,.03,.04,.025,.025)
  return time=>{fish.rotation.y=time*1.5}
}

function yacht(root){
  disc(root,0x2bc4e8,0,.028,0,.23,.056)
  const hull=group(root,0,.08,0)
  box(hull,0xfffdf6,0,.03,0,.38,.09,.17,.035)
  box(hull,0x2787e5,0,.045,0,.39,.028,.175,.01)
  box(hull,0x9beaff,-.02,.105,0,.17,.07,.13,.025)
  box(hull,gold,-.02,.15,0,.14,.022,.11,.01)
  ball(hull,0xffffff,-.21,.01,.05,.035)
  ball(hull,0xffffff,-.21,.01,-.05,.035)
  return time=>{
    hull.position.y=.085+.016*Math.sin(time*3.1)
    hull.rotation.z=.07*Math.sin(time*2.6)
  }
}

function parasail(root){
  disc(root,0x2bc4e8,0,.028,0,.23,.056)
  box(root,coral,-.09,.075,0,.18,.06,.1,.02)
  const chute=group(root,.06,.34,0)
  const dome=new T.Mesh(
    new T.SphereGeometry(.17,14,10,0,Math.PI*2,0,Math.PI*.5),
    new T.MeshStandardMaterial({color:gold,roughness:.35,side:T.DoubleSide})
  )
  chute.add(dome)
  for(const s of [-1,1]){
    box(chute,0xfff6dc,0,-.09,s*.07,.012,.18,.012,0).rotation.x=s*.32
  }
  ball(chute,0xff7ea8,0,-.18,0,.045)
  return time=>{
    chute.position.y=.34+.035*Math.sin(time*2.4)
    chute.rotation.z=.11*Math.sin(time*1.9)
  }
}

function shellMesh(parent,capacity){
  const ribs=new T.InstancedMesh(new T.SphereGeometry(1,12,8),
    new T.MeshStandardMaterial({emissive:0x612500}),capacity*8)
  parent.add(ribs)
  for(let i=0;i<ribs.count;i++)ribs.setColorAt(i,new T.Color(i%2?gold:0xffec72))
  ribs.count=0
  return ribs
}
function addShell(ribs,x,y){
  const lobe=new T.Object3D()
  for(let j=-3;j<=3;j++){
    const angle=j*.31
    lobe.position.set(x+.15*Math.sin(angle),y+.15*Math.cos(angle),0)
    lobe.rotation.z=-angle
    lobe.scale.set(.06,.161,.064)
    lobe.updateMatrix()
    ribs.setMatrixAt(ribs.count++,lobe.matrix)
  }
  lobe.position.set(x,y-.056,0)
  lobe.rotation.z=0
  lobe.scale.set(.109,.049,.061)
  lobe.updateMatrix()
  ribs.setMatrixAt(ribs.count++,lobe.matrix)
}

const STORY_KEEPSAKE_IDS=[
  'sydney-ticket','opera-origami','flight-boarding-pass',
  'pek-tag','heart-rubbing','home-photo',
  'garage-torch','luna-ticket','dawn-crystal-986'
]

function makeStoryKeepsake(parent,id){
  const root=group(parent)
  if(id==='sydney-ticket'){
    box(root,cream,0,.18,0,.38,.26,.05,.02)
    box(root,coral,0,.24,.03,.32,.07,.02,0)
    ball(root,0xd1223e,0,.09,.035,.055)
  }else if(id==='opera-origami'){
    disc(root,0x1f5f8c,0,.03,0,.25,.06)
    for(const [x,h] of [[-.11,.24],[0,.34],[.12,.2]]){
      cone(root,0xfffdf5,x,h/2+.05,0,.09,h)
    }
  }else if(id==='flight-boarding-pass'){
    box(root,0x274073,0,.08,0,.36,.12,.22,.02)
    cone(root,0xfff9eb,0,.28,0,.12,.34)
    box(root,coral,0,.28,0,.34,.04,.1,0)
  }else if(id==='pek-tag'){
    box(root,0xc81f38,0,.2,0,.28,.36,.06,.03)
    box(root,gold,0,.26,.035,.2,.08,.02,0)
    ball(root,cream,0,.39,0,.04)
  }else if(id==='heart-rubbing'){
    disc(root,gold,0,.28,0,.15,.22)
    ball(root,0xffe485,0,.14,0,.06)
    box(root,0x52a956,0,.42,0,.24,.05,.05,0)
  }else if(id==='home-photo'){
    box(root,gold,0,.19,0,.36,.28,.06,.02)
    box(root,0xff9e7c,0,.19,.035,.28,.2,.015,0)
    ball(root,0xff5275,0,.37,0,.07)
  }else if(id==='garage-torch'){
    const t=group(root,0,.14,0);t.rotation.z=-.45
    disc(t,0x33475b,0,0,0,.075,.34)
    disc(t,new T.MeshStandardMaterial({color:0xffe482,emissive:0xffb830,emissiveIntensity:1.1}),0,.2,0,.11,.08)
  }else if(id==='luna-ticket'){
    box(root,0xffcf78,0,.19,0,.38,.24,.05,.02)
    ball(root,coral,0,.2,.035,.07)
    box(root,0x3c2c66,0,.34,0,.28,.06,.05,0)
  }else{
    const mat=new T.MeshStandardMaterial({color:0x78f5e6,emissive:0x3cd4c8,emissiveIntensity:1.1,roughness:.2})
    const oct=new T.Mesh(new T.OctahedronGeometry(.18,0),mat)
    oct.position.y=.26
    root.add(oct)
    disc(root,gold,0,.04,0,.16,.06)
    return time=>{oct.rotation.y=time*1.6;oct.position.y=.26+Math.sin(time*3)*.04}
  }
}

// Keep the park's stamp IDs (0..8 classic + 12..16 mega & water sports, preserving 9..11 pawprints).
const souvenirs=[
  [0,wheel],[1,carousel],[2,train],[3,car],[4,slide],
  [5,trampoline],[6,balloon],[7,castle],[8,duck],
  [12,coaster],[13,rafting],[14,aquarium],[15,yacht],[16,parasail]
]
function cabinet(room){
  const shelf=group(room,-5.84,2.29,1.1)
  shelf.rotation.y=Math.PI/2
  box(shelf,0x287375,0,1.04,0,6.34,2.08,.094)
  for(const x of [-3.16,3.16])box(shelf,oak,x,1.04,.244,.101,2.12,.59)
  for(const y of [0,.59,1.18,2.09]){
    box(shelf,oak,0,y,.271,6.51,.095,.638)
    box(shelf,cream,0,y,.596,6.37,.038,.018)
  }
  // Use a single draw call for all 160 lobes when every shell is displayed.
  const ribs=shellMesh(shelf,20)
  ribs.position.z=.32
  // Top-tier miniature 3D exhibition for Bubu's 6 Journey Keepsakes + 3 Nightmare Relics!
  const storyNodes=new Map()
  const storyAnims=[]
  STORY_KEEPSAKE_IDS.forEach((id,i)=>{
    const slot=group(shelf,(i-4)*.67,2.14,.3)
    slot.userData.storyKeepsake=id
    slot.visible=false
    const anim=makeStoryKeepsake(slot,id)
    if(anim)storyAnims.push({slot,anim})
    storyNodes.set(id,slot)
  })
  function sync(items,storyKeepsakes=[]){
    ribs.count=0
    for(let i=0;i<20;i++){
      if(items.has('shell-'+i))addShell(ribs,(i%10-4.5)*.614,.151+Math.floor(i/10)*.59)
    }
    ribs.instanceMatrix.needsUpdate=true
    ribs.computeBoundingSphere()
    const got=new Set(storyKeepsakes)
    for(const [id,node] of storyNodes)node.visible=got.has(id)
  }
  function tickStory(time){
    for(const {slot,anim} of storyAnims)if(slot.visible)anim(time)
  }
  return {shelf,sync,tickStory}
}

function bearClock(root){
  const fur=0x935236
  for(const s of [-1,1]){
    ball(root,fur,s*.425,.387,0,.224,.224,.116)
    ball(root,0xe99276,s*.425,.387,.066,.143,.143,.064)
  }
  disc(root,fur,0,0,0,.587,.196).rotation.x=Math.PI/2
  disc(root,gold,0,0,.11,.495,.04).rotation.x=Math.PI/2
  disc(root,cream,0,0,.13,.461,.036).rotation.x=Math.PI/2
  for(let i=0;i<12;i++){
    const tick=group(root)
    tick.rotation.z=i*Math.PI/6
    box(tick,navy,0,.389,.154,.032,i%3===0?.102:.049,.021)
  }
  const hour=group(root),minute=group(root)
  box(hour,navy,0,.098,.173,.057,.237,.036)
  box(minute,coral,0,.142,.206,.037,.344,.036)
  ball(root,fur,0,0,.226,.049)
  let ring=0
  root.userData.trigger=()=>{ring=1}
  return (time,gameHour)=>{
    const h=Number.isFinite(gameHour)?gameHour:((Date.now()/3600000+8)%24)
    const totalMinutes=(h*60)%720
    minute.rotation.z=-Math.PI*(totalMinutes%60)/30
    hour.rotation.z=-Math.PI*totalMinutes/360
    if(ring>0){
      ring=Math.max(0,ring-.03)
      root.rotation.z=Math.sin(time*24)*.1*ring
    }else root.rotation.z=0
  }
}

function starLamp(root){
  disc(root,teal,0,.061,0,.324,.122)
  disc(root,gold,0,.152,0,.057,.204)
  const shape=new T.Shape()
  for(let i=0;i<10;i++){
    const radius=i%2?.225:.424
    const x=radius*Math.sin(i*Math.PI/5),y=radius*Math.cos(i*Math.PI/5)
    if(i===0)shape.moveTo(x,y)
    else shape.lineTo(x,y)
  }
  shape.closePath()
  const glow=new T.MeshStandardMaterial({color:0xffdc68,emissive:0xff9224})
  const star=new T.Mesh(new T.ExtrudeGeometry(shape,{
    depth:.13,bevelThickness:.068,bevelSize:.05,bevelSegments:4
  }),glow)
  star.position.set(0,.548,-.065)
  root.add(star)
  for(const side of [-1,1]){
    ball(root,ink,side*.104,.551,.134,.024,.035,.014)
    ball(root,coral,side*.155,.501,.134,.035,.017,.014)
  }
  const light=new T.PointLight(0xffbb51,1,2.5)
  light.position.set(0,.57,.27)
  root.add(light)
  return time=>{
    glow.emissiveIntensity=.75+.18*Math.sin(time*2)
    light.intensity=glow.emissiveIntensity*1.6
  }
}

function whaleRug(root){
  const map=paint(c=>{
    function oval(color,x,y,w,h,angle=0){
      c.fillStyle=color
      c.beginPath()
      c.ellipse(x,y,w,h,angle,0,Math.PI*2)
      c.fill()
    }
    oval('#fff1d1',256,256,255,255)
    oval('#479ba5',256,256,245,245)
    c.lineWidth=4
    c.setLineDash([9,10])
    c.strokeStyle='#fbe4a2'
    c.beginPath()
    c.arc(256,256,231,0,Math.PI*2)
    c.stroke()
    oval('#91dccf',256,256,215,215)
    const blue='#386397'
    for(const x of [117,159,205,251,297,343,389])oval('#fff6de',x,379,24,11)
    oval(blue,233,270,119,88)
    oval(blue,320,284,68,36,-.5)
    oval(blue,395,218,46,20,-.87)
    oval(blue,354,215,44,20,1.12)
    oval('#fff2ce',218,323,88,34,.09)
    oval('#21304c',160,255,10,12)
    oval('#ffffff',158,251,4,4)
    oval('#f78d84',188,278,14,9)
    oval('#5a8dd2',277,309,43,21,.45)
    for(const side of [-1,1])oval('#fff8e9',223+side*27,134,13,33,side*.87)
    oval('#fff8e9',223,94,9,21)
    for(const [x,y,r] of [[106,190,12],[130,149,7],[324,137,12],[385,316,13],[419,280,6]]){
      oval('#fef7ed',x,y,r,r)
      oval('#74d2cc',x,y,r*.66,r*.66)
    }
  })
  const rug=new T.Mesh(new T.PlaneGeometry(5.22,4.78),new T.MeshStandardMaterial({map,alphaTest:.5}))
  rug.receiveShadow=true
  rug.rotation.x=-Math.PI/2
  root.add(rug)
  const bubbles=Array.from({length:10},(_,i)=>{
    const m=new T.Mesh(
      new T.SphereGeometry(.095,12,10),
      new T.MeshStandardMaterial({color:0xc9f8ff,emissive:0x55c4df,emissiveIntensity:.35,transparent:true,opacity:.68,roughness:.12})
    )
    m.visible=false
    root.add(m)
    return {mesh:m,phase:i/10}
  })
  let bubblePlay=0
  root.userData.trigger=()=>{bubblePlay=2.2}
  return t=>{
    if(bubblePlay>0){
      bubblePlay=Math.max(0,bubblePlay-.016)
      bubbles.forEach((b,i)=>{
        b.mesh.visible=true
        const f=(t*.65+b.phase)%1
        b.mesh.position.set(Math.sin(i*1.9+t*2)*.95,.18+f*1.65,Math.cos(i*2.3+t*1.6)*.85)
        const s=Math.sin(f*Math.PI)*(.6+Math.min(1,bubblePlay)*.75)
        b.mesh.scale.setScalar(Math.max(.01,s))
      })
    }else bubbles.forEach(b=>{b.mesh.visible=false})
  }
}

function flowers(root){
  ball(root,teal,0,.22,0,.242,.234,.242)
  disc(root,teal,0,.419,0,.127,.212)
  disc(root,cream,0,.486,0,.149,.059)
  for(let i=-1;i<=1;i++){
    const stem=group(root,0,.51,0)
    stem.rotation.z=-i*.45
    stem.rotation.y=i*.346
    const h=i===0?.738:.497
    disc(stem,0x599145,0,h/2,0,.019,h)
    ball(stem,0x7eb940,i*.08,.172,0,.061,.142,.031).rotation.z=-i*.821
    const bloom=group(stem,0,h,0)
    bloom.rotation.x=-.35
    for(let j=0;j<9;j++){
      const petal=group(bloom)
      petal.rotation.z=2*Math.PI*j/9
      ball(petal,j%2?gold:0xffd746,0,.157,0,.061,.089,.027)
    }
    ball(bloom,0x8d4728,0,0,.037,.117,.117,.047)
  }
  let sway=0
  root.userData.trigger=()=>{sway=1}
  return t=>{
    if(sway>0)sway=Math.max(0,sway-.025)
    root.rotation.z=Math.sin(t*12)*.12*sway
  }
}

export function createDecor(interiors,world){
  const [living,bedroom,kitchen]=interiors
  const layout=createLayout(world)
  const {shelf,sync:syncShells,tickStory}=cabinet(living)
  const slots=new Map()
  function slot(id,parent,x,y,z,build){
    const node=new T.Group()
    node.position.set(x,y,z)
    node.name=id
    if(!id.startsWith('park-'))node.userData.itemId=id
    else{
      node.userData.souvenirId=Number(id.slice(5))
      node.userData.souvenirPop=()=>{
        let p=1
        const hop=()=>{
          p=Math.max(0,p-.06)
          node.position.y=y+Math.sin(p*Math.PI)*.24
          node.rotation.y=p*Math.PI*2
          if(p>0)requestAnimationFrame(hop)
          else{node.position.y=y;node.rotation.y=0}
        }
        hop()
      }
    }
    slots.set(id,{node,parent,build})
  }
  souvenirs.forEach(([stampId,build],i)=>{
    slot('park-'+stampId,shelf,(i-6.5)*.445,1.231,.314,build)
    slots.get('park-'+stampId).node.scale.setScalar(.8)
  })
  slot('lamp',bedroom,1.7,1.16,-4,starLamp)
  slots.get('lamp').node.userData.keepsake='lamp'
  slot('clock',living,-4.32,3.76,-4.74,bearClock)
  slot('flowers',kitchen,4.73,1.07,3.3,flowers)
  for(const [id,p] of Object.entries(pieces)){
    slot(id,interiors[p.room],p.x,id==='rug'?.045:0,p.z,p.build??whaleRug)
  }
  living.userData.northWallNodes=[]
  living.userData.cutDecor=camera=>{
    shelf.visible=camera.x>-6
    slots.get('clock').node.visible=camera.z>-5
    for(const n of living.userData.northWallNodes)n.visible=n.userData.wallAllowed!==false&&camera.z>-5
  }
  const shell=new T.Group()
  addShell(shellMesh(shell,1),0,0)
  function model(id){
    if(id==='shell'||id.startsWith('shell-'))return shell
    const slot=slots.get(id)
    if(slot.build){
      slot.animate=slot.build(slot.node)
      slot.animate?.(1.1)
      slot.build=null
    }
    return slot.node
  }
  function sync(displayed,design,storyKeepsakes=[]){
    const items=new Set(displayed)
    layout.sync(items,design)
    syncShells(items,storyKeepsakes)
    for(const [id,slot] of slots){
      const {node}=slot
      if(!items.has(id)){
        node.removeFromParent()
        continue
      }
      if(pieces[id]){
        const {room,x,z,r}=layout.placement(id)
        node.position.set(x,node.position.y,z)
        node.rotation.y=r*Math.PI/2
        slot.parent=interiors[room]
      }
      if(node.parent!==slot.parent)slot.parent.add(model(id))
    }
  }
  function shot(id){
    if(!pieces[id])return
    const {room,x,z,r}=layout.placement(id)
    const offset=interiors[room].position
    const {w,h,d}=pieces[id]
    const span=Math.max(w,d,h)*1.41
    return {at:[offset.x+x,h*.5,offset.z+z],yaw:r*Math.PI/2+.12,pitch:id==='rug'?1.39:.44,
      w:span,h:span}
  }
  function update(time){
    tickStory(time)
    for(const {node,animate} of slots.values()){
      if(node.parent)animate?.(time,world.hour)
    }
  }
  function trigger(id){
    slots.get(id)?.node?.userData?.trigger?.()
  }
  function setEaselImage(img){
    slots.get('easel')?.node?.userData?.setCanvasImage?.(img)
  }
  function positionOf(id){
    const slot=slots.get(id)
    if(!slot||!slot.node.parent)return null
    const out=new T.Vector3()
    slot.node.getWorldPosition(out)
    return out
  }
  return {sync,update,model,shot,size,placement:layout.placement,canPlace:layout.canPlace,trigger,setEaselImage,positionOf}
}
