import * as T from 'three'
import {ball,box,group,paint} from './art.js'
import plushUrl from './plush.jpg'

const {sin,cos,PI}=Math
const {clamp,lerp,smoothstep}=T.MathUtils

let sharedFur=null
function furMaterial(){
  if(sharedFur)return sharedFur
  const map=new T.TextureLoader().load(plushUrl)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(6,4)
  sharedFur=new T.MeshStandardMaterial({
    color:0xc99357,
    map,
    bumpMap:map,
    bumpScale:.048,
    roughness:.88,
    metalness:.02
  })
  return sharedFur
}

function makeHeartTag(){
  const shape=new T.Shape()
  shape.moveTo(0,-.14)
  shape.bezierCurveTo(-.17,-.04,-.2,.14,-.08,.18)
  shape.bezierCurveTo(-.02,.2,0,.13,0,.1)
  shape.bezierCurveTo(0,.13,.02,.2,.08,.18)
  shape.bezierCurveTo(.2,.14,.17,-.04,0,-.14)
  const geo=new T.ExtrudeGeometry(shape,{depth:.018,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:2})
  geo.center()

  const labelTex=paint(c=>{
    c.fillStyle='#b71c32'
    c.fillRect(0,0,512,512)
    c.strokeStyle='#ffccd5'
    c.lineWidth=18
    c.strokeRect(26,26,460,460)
    c.fillStyle='#fff6f8'
    c.textAlign='center'
    c.font='bold 56px sans-serif'
    c.fillText("VALENTINE'S",256,210)
    c.font='bold 72px sans-serif'
    c.fillText('PLUSH',256,292)
    c.fillText('BEAR',256,374)
  })
  const tagMat=new T.MeshStandardMaterial({color:0xbd1d34,roughness:.45})
  const node=new T.Group()
  const heart=new T.Mesh(geo,tagMat)
  heart.castShadow=true
  node.add(heart)
  const front=new T.Mesh(
    new T.PlaneGeometry(.19,.17),
    new T.MeshBasicMaterial({map:labelTex})
  )
  front.position.set(0,.01,.018)
  node.add(front)
  const back=front.clone()
  back.rotation.y=PI
  back.position.z=-.018
  node.add(back)
  return node
}

/**
 * Builds Bubu (布布) based on the real photos:
 * warm honey-caramel curly plush teddy bear, crimson satin ribbon bow,
 * red heart ear tag on his left ear, cream muzzle with warm wide smile & pale paw pads.
 */
export function buildBubu(parent){
  const fur=furMaterial()
  const cream=new T.MeshStandardMaterial({color:0xf7e0bc,roughness:.85})
  const pawPad=new T.MeshStandardMaterial({color:0xecd1ad,roughness:.88})
  const dark=new T.MeshStandardMaterial({color:0x1b1519,roughness:.3})
  const ribbonMat=new T.MeshStandardMaterial({color:0xc91b36,roughness:.38,metalness:.06})
  const height=2.12

  const root=group(parent)
  root.name='布布'
  const pivot=group(root,0,height/2,0)
  const base=group(pivot,0,-height/2,0)

  // Chubby plush torso
  const body=group(base,0,.76,0)
  ball(body,fur,0,0,0,.47,.54,.39)
  ball(body,fur,0,-.08,.12,.38,.36,.32)
  // Soft fluffy tail
  const tail=ball(body,fur,0,-.22,-.37,.14,.14,.14)

  // Iconic crimson-red satin ribbon bow around neck
  const bow=group(body,0,.43,.27)
  // Neck band
  const collar=new T.Mesh(new T.TorusGeometry(.32,.048,10,28),ribbonMat)
  collar.rotation.x=PI/2+.1
  collar.position.set(0,.02,-.26)
  bow.add(collar)
  // Center bow knot
  ball(bow,ribbonMat,0,.02,.08,.09,.08,.07)
  // Left & right ribbon loops
  const bowLoops=[]
  for(const s of [-1,1]){
    const loop=group(bow,s*.16,.03,.06)
    const lMesh=ball(loop,ribbonMat,0,0,0,.17,.1,.06)
    lMesh.rotation.z=s*-.18
    bowLoops.push(loop)
  }
  // Two long flowing satin ribbon tails hanging down Bubu's chest
  const ribbonTails=[]
  for(const s of [-1,1]){
    const tailPivot=group(bow,s*.09,-.02,.09)
    const strip=box(tailPivot,ribbonMat,s*.07,-.24,.03,.13,.46,.028,.01)
    strip.rotation.z=s*.26
    strip.castShadow=false
    ribbonTails.push(tailPivot)
  }

  // Head
  const head=group(body,0,.8,.03)
  ball(head,fur,0,0,0,.56,.52,.49)
  // Fluffy cheek puffs
  for(const s of [-1,1])ball(head,fur,s*.31,-.12,.16,.24,.21,.22)

  // Ears + iconic red heart ear tag on Bubu's left ear (+X)
  const ears=[]
  let earTag=null
  for(const s of [-1,1]){
    const ear=group(head,s*.4,.39,-.02)
    ball(ear,fur,0,0,0,.2,.2,.12)
    ball(ear,pawPad,0,-.01,.06,.12,.12,.06)
    ear.rotation.z=-s*.22
    ears.push(ear)
    if(s===1){
      earTag=group(ear,.16,-.06,.05)
      const tagMesh=makeHeartTag()
      tagMesh.scale.setScalar(.95)
      tagMesh.position.set(.06,-.12,0)
      earTag.add(tagMesh)
      earTag.rotation.z=.22
    }
  }

  // Large cream-beige muzzle, black oval nose & warm wide smile
  const muzzle=group(head,0,-.14,.42)
  ball(muzzle,cream,0,0,0,.3,.22,.2)
  ball(muzzle,dark,0,.05,.185,.125,.085,.065)
  // Gloss highlight on nose
  ball(muzzle,0x493b42,-.035,.078,.235,.028,.016,.014).castShadow=false
  // Vertical philtrum + wide curved smile painted neatly via curved tubes
  const smileCurve=new T.CatmullRomCurve3([
    new T.Vector3(-.18,-.04,.13),
    new T.Vector3(-.09,-.11,.178),
    new T.Vector3(0,-.125,.19),
    new T.Vector3(.09,-.11,.178),
    new T.Vector3(.18,-.04,.13)
  ])
  const smileMesh=new T.Mesh(new T.TubeGeometry(smileCurve,20,.011,6,false),dark)
  muzzle.add(smileMesh)
  box(muzzle,dark,0,-.045,.185,.014,.14,.014,0).castShadow=false

  // Close-set bright dark eyes with white catchlights
  const eyes=[],crosses=[]
  for(const s of [-1,1]){
    const eye=group(head,s*.16,.09,.45)
    ball(eye,dark,0,0,0,.062,.075,.045)
    ball(eye,0xffffff,-.016,.024,.038,.018).castShadow=false
    eyes.push(eye)
    const cross=group(head,s*.16,.09,.47)
    for(const tilt of [-.78,.78]){
      box(cross,0x2b191d,0,0,0,.15,.028,.028,.01).rotation.z=tilt
    }
    cross.visible=false
    crosses.push(cross)
  }

  // Arms
  const arms=[]
  for(const s of [-1,1]){
    const arm=group(body,s*.44,.27,0)
    ball(arm,fur,0,-.18,0,.16,.28,.16)
    ball(arm,fur,0,-.39,.05,.17,.17,.17)
    arms.push(arm)
  }

  // Legs with pale beige paw pads
  const legs=[]
  for(const s of [-1,1]){
    const leg=group(base,s*.23,.48,0)
    ball(leg,fur,0,-.19,0,.19,.27,.19)
    ball(leg,fur,0,-.35,.12,.21,.16,.27)
    ball(leg,pawPad,0,-.36,.24,.15,.12,.06)
    legs.push(leg)
  }

  // ===== Unlockable 3D Red-Ribbon Button Wardrobe Accessories! =====
  const outfitNodes={}
  // 1) 'hat': Sydney Beach Straw Hat (6 buttons)
  const hat=group(head,0,.49,-.02);hat.rotation.z=.09;hat.rotation.x=-.08
  const strawMat=new T.MeshStandardMaterial({color:0xf3d488,roughness:.75})
  const hatBrim=new T.Mesh(new T.CylinderGeometry(.66,.7,.06,24),strawMat);hat.add(hatBrim)
  const hatCrown=new T.Mesh(new T.CylinderGeometry(.38,.44,.28,20),strawMat);hatCrown.position.y=.15;hat.add(hatCrown)
  const hatRibbon=new T.Mesh(new T.TorusGeometry(.42,.042,8,24),ribbonMat);hatRibbon.rotation.x=PI/2;hatRibbon.position.y=.06;hat.add(hatRibbon)
  hat.visible=false;outfitNodes.hat=hat

  // 2) 'shades': Cool Aviator Sunglasses (12 buttons)
  const shades=group(head,0,.09,.48)
  const goldMat=new T.MeshStandardMaterial({color:0xffd464,roughness:.25,metalness:.6})
  const lensMat=new T.MeshStandardMaterial({color:0x1b2845,roughness:.12,metalness:.45})
  for(const s of [-1,1]){
    const rim=new T.Mesh(new T.TorusGeometry(.14,.02,8,20),goldMat);rim.position.set(s*.17,0,0);shades.add(rim)
    const lens=new T.Mesh(new T.CircleGeometry(.13,18),lensMat);lens.position.set(s*.17,0,.008);shades.add(lens)
  }
  box(shades,goldMat,0,.03,0,.1,.025,.025,0)
  shades.visible=false;outfitNodes.shades=shades

  // 3) 'pack': Starlight Origami Jet Backpack (20 buttons)
  const pack=group(body,0,.08,-.42)
  const packMat=new T.MeshStandardMaterial({color:0xfff8eb,roughness:.35,side:T.DoubleSide})
  const wGeo=new T.BufferGeometry()
  wGeo.setAttribute('position',new T.BufferAttribute(new Float32Array([
    0,.42,-.06,  -.56,-.32,-.14,  -.08,-.22,-.04,
    0,.42,-.06,   .08,-.22,-.04,   .56,-.32,-.14
  ]),3))
  wGeo.computeVertexNormals()
  pack.add(new T.Mesh(wGeo,packMat))
  box(pack,ribbonMat,0,.04,-.06,.09,.56,.06,.01)
  pack.visible=false;outfitNodes.pack=pack

  // 4) 'crown': 9,000 km Golden Reunion Crown (30 buttons)
  const crown=group(head,0,.54,0)
  const cBand=new T.Mesh(new T.CylinderGeometry(.25,.22,.16,16),goldMat);crown.add(cBand)
  for(let i=0;i<5;i++){
    const a=(i/5)*PI*2
    const spike=new T.Mesh(new T.ConeGeometry(.065,.18,6),goldMat)
    spike.position.set(Math.cos(a)*.21,.15,Math.sin(a)*.21);crown.add(spike)
  }
  ball(crown,ribbonMat,0,.03,.24,.055)
  crown.visible=false;outfitNodes.crown=crown

  function setOutfit(list=[]){
    const set=new Set(Array.isArray(list)?list:[])
    for(const [k,node] of Object.entries(outfitNodes)){
      node.visible=set.has(k)
    }
    // Crown sits neatly above hat if both worn!
    crown.position.y=set.has('hat')?.82:.54
  }

  let stride=0
  const pose={walk:0,run:0,air:0,sit:0,wave:0,push:0,stomp:0,cheer:0,hug:0}

  function animate(t,dt,walking,air,dizzy=false,action='',motion={}){
    const speed=motion.speed??(walking?4.4:0)
    const run=smoothstep(speed,4.5,7.5)
    const gait=min(1,speed/3.4)
    const blend=dt===0?1:1-Math.exp(-15*dt)
    pose.walk=lerp(pose.walk,gait,blend)
    pose.run=lerp(pose.run,run,blend)
    pose.air=lerp(pose.air,air?1:0,blend)
    for(const k of ['sit','wave','push','stomp','cheer','hug']){
      pose[k]=lerp(pose[k],action===k?1:0,blend)
    }

    const {walk,sit,wave,push,stomp,cheer,hug}=pose
    const wind=motion.wind??0
    stride+=dt*(5.6+speed*1.05)
    const step=sin(stride)*walk
    const bounce=step*step*(.05+.03*run)
    const breath=sin(t*2.4)
    const sink=sit*.34+stomp*.28

    pivot.position.y=height/2+bounce-sink+cheer*abs(sin(t*7))*.24
    body.position.y=.76+breath*.014
    body.rotation.set(
      .06*walk+.1*run+.28*push+.18*stomp-.08*sit,
      -step*.11,
      -step*.06
    )
    head.rotation.set(
      -.05+.03*breath+.1*stomp-.14*cheer,
      .12*sin(t*.85)*(1-walk),
      .055*sin(t*1.6)+.08*wave*sin(t*6)
    )
    tail.position.x=.05*step

    // Ribbon tails sway with walking & sea breeze!
    ribbonTails.forEach((rt,i)=>{
      const s=i*2-1
      rt.rotation.x=-.14*walk-.18*pose.air-wind*.35+sin(t*5.5+i)*(.07+.16*walk+wind*.18)
      rt.rotation.z=s*(.08+.07*sin(t*4+i))+wind*.12
    })
    if(earTag){
      earTag.rotation.z=.22+sin(t*3.6)*(.09+.18*walk+wind*.22)
      earTag.rotation.x=sin(t*2.8)*(.06+wind*.14)
    }

    const blink=smoothstep(Math.abs(t%4.1-3.1),.02,.1)
    for(let i=0;i<2;i++){
      const s=i*2-1
      const swing=step*s
      ears[i].rotation.z=-s*(.22+.08*walk*sin(stride*2))
      eyes[i].visible=!dizzy
      crosses[i].visible=dizzy
      eyes[i].scale.y=Math.max(.08,blink*(1-.9*hug))

      const leg=legs[i]
      leg.rotation.x=lerp(swing*(.7+.25*run),-.42-.3*s,pose.air)
      leg.rotation.x=lerp(leg.rotation.x,-1.48+.09*sin(t*3+i),sit)
      leg.rotation.z=s*(.08*pose.air+.18*sit+.12*stomp)

      const arm=arms[i]
      const greet=i===1?wave:0
      let ax=-swing*(.68+.22*run)
      ax=lerp(ax,-1.45,push)
      ax=lerp(ax,-1.35,hug)
      ax=lerp(ax,-.35,sit)
      const az=s*(.24+pose.air*1.15+greet*(2.0+.45*sin(t*11))+cheer*(2.2+.35*sin(t*10+i))+stomp*.85)
      arm.rotation.set(ax,-s*(.25*hug),az,'YXZ')
    }
  }

  animate(0,0,false,false)
  return {root,pivot,body,head,height,bow,animate,setOutfit}
}

const {min,abs}=Math
