import * as T from 'three'
import {ball,box,disc,group,paint,addFleece} from './art.js'
import {readSave} from './world-save.js'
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
  const skull=ball(head,fur,0,0,0,.56,.52,.49)
  addFleece(skull,0xc99357,3800)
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

  // Soft rosy plush blush cheeks (bloom subtly when happy/shy/petted)
  const cheeks=[]
  const blushMat=new T.MeshStandardMaterial({color:0xf28d79,roughness:.9})
  for(const s of [-1,1]){
    const cheek=ball(head,blushMat,s*.31,-.08,.405,.072,.032,.024)
    cheek.rotation.y=s*.48
    cheek.castShadow=false
    cheeks.push(cheek)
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
  // Soft expressive open mouth for yawns, giggles & plush chatter
  const mouthOpen=ball(muzzle,0x7c2938,0,-.108,.182,.058,.055,.032)
  mouthOpen.castShadow=false
  mouthOpen.scale.setScalar(.0001)
  mouthOpen.visible=false

  // Close-set bright dark eyes with white catchlights + joyful curved ^ ^ eyes
  const eyes=[],highlights=[],happyEyes=[],crosses=[]
  const happyGeo=new T.TorusGeometry(.056,.015,6,14,PI)
  for(const s of [-1,1]){
    const eye=group(head,s*.16,.09,.45)
    ball(eye,dark,0,0,0,.062,.075,.045)
    const hl=ball(eye,0xffffff,-.016,.024,.038,.018)
    hl.castShadow=false
    highlights.push(hl)
    eyes.push(eye)
    const happy=new T.Mesh(happyGeo,dark)
    happy.position.set(s*.16,.072,.48)
    happy.visible=false
    head.add(happy)
    happyEyes.push(happy)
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

  // 5) Removable 3D Chef Toque & Gingham Cooking Apron for interactive cooking studio!
  const chefHat=group(head,0,.5,-.01)
  const toqueWhite=new T.MeshStandardMaterial({color:0xfffaf0,roughness:.78})
  disc(chefHat,toqueWhite,0,.07,0,.25,.16)
  disc(chefHat,0xd9444a,0,.01,0,.258,.045)
  for(let i=0;i<6;i++){
    const a=i*PI*2/6
    ball(chefHat,toqueWhite,cos(a)*.14,.22,sin(a)*.14,.15,.13,.15)
  }
  ball(chefHat,toqueWhite,0,.27,0,.17,.14,.17)
  chefHat.visible=false

  const chefApron=group(body,0,-.06,.37)
  const apronTex=paint(c=>{
    c.fillStyle='#fff6e0'
    c.fillRect(0,0,512,512)
    c.fillStyle='#f06b5460'
    for(let i=0;i<512;i+=64){
      c.fillRect(i,0,28,512)
      c.fillRect(0,i,512,28)
    }
    c.fillStyle='#ffcb54'
    c.fillRect(140,260,232,140)
    c.strokeStyle='#d47b3a';c.lineWidth=10;c.strokeRect(140,260,232,140)
  })
  const apronMat=new T.MeshStandardMaterial({map:apronTex,roughness:.8})
  box(chefApron,apronMat,0,-.02,0,.52,.56,.07,.03)
  box(chefApron,0xfff6e0,0,.32,-.02,.32,.16,.05,.02)
  chefApron.visible=false

  function setChefGear(on){
    chefHat.visible=!!on
    chefApron.visible=!!on
    if(on){
      chefHat.position.y=outfitNodes.hat.visible?.84:.5
    }
  }

  function setOutfit(list=[]){
    const set=new Set(Array.isArray(list)?list:[])
    for(const [k,node] of Object.entries(outfitNodes)){
      node.visible=set.has(k)
    }
    // Crown sits neatly above hat if both worn!
    crown.position.y=set.has('hat')?.82:.54
    if(chefHat.visible)chefHat.position.y=set.has('hat')?.84:.5
  }

  root.traverse(o=>{o.userData.actorPart='body'})
  head.traverse(o=>{o.userData.actorPart='head'})

  let stride=0,prevStrideSin=0
  let blinkClock=1.8+Math.random()*2.5,blinkProg=0,doubleBlink=false
  let gazeY=0,gazeX=0,tiltZ=0,mouthW=0,blushW=0,squishVal=0,squishVel=0
  let prevYaw=null,turnLag=0,turnVel=0,stopLean=0,wasWalking=false
  const pose={
    walk:0,run:0,air:0,sit:0,wave:0,push:0,stomp:0,cheer:0,hug:0,
    yawn:0,rub:0,dance:0,tickle:0,pet:0,shy:0,chat:0,lookOut:0,
    eat:0,bump:0,toss:0,read:0,cook:0,play:0,lounge:0,bedJump:0
  }

  function poke(strength=.16){
    squishVel-=strength*14
  }

  function animate(t,dt,walking,air,dizzy=false,action='',motion={}){
    const speed=motion.speed??(walking?4.4:0)
    const run=smoothstep(speed,4.5,7.5)
    const gait=min(1,speed/3.4)
    const blend=dt===0?1:1-Math.exp(-12*dt)
    const gazeBlend=dt===0?1:1-Math.exp(-7*dt)
    pose.walk=lerp(pose.walk,gait,blend)
    pose.run=lerp(pose.run,run,blend)
    pose.air=lerp(pose.air,air?1:0,blend)
    for(const k of ['sit','wave','push','stomp','cheer','hug','yawn','rub','dance','tickle','pet','shy','chat','lookOut','eat','bump','toss','read','cook','play','lounge','bedJump']){
      pose[k]=lerp(pose[k],action===k?1:0,blend)
    }

    const {walk,sit,wave,push,stomp,cheer,hug,yawn,rub,dance,tickle,pet,shy,chat,lookOut,eat,bump,toss,read,cook,play,lounge,bedJump}=pose
    const wind=motion.wind??0
    const mood=motion.mood??'normal'
    const talk=motion.talk??0
    const wag=motion.wag??0
    const rubX=motion.rubX??0
    const rubY=motion.rubY??0
    const prevS=prevStrideSin
    stride+=dt*(5.6+speed*1.05)
    const curS=sin(stride)
    if(walking&&dt>0&&((prevS<=0&&curS>0)||(prevS>=0&&curS<0))){
      motion.onStep?.()
    }
    prevStrideSin=curS
    const step=curS*walk
    const bounce=step*step*(.05+.03*run)
    const breath=sin(t*2.35)
    const sink=sit*.34+stomp*.28

    // Real angular velocity spring physics for ears, crimson ribbon tails, heart ear tag & tail!
    if(dt===0){
      prevYaw=root.rotation.y
      turnLag=0;turnVel=0;stopLean=0;wasWalking=walking
    }else{
      const yawNow=root.rotation.y
      if(prevYaw===null)prevYaw=yawNow
      const dYaw=Math.atan2(sin(yawNow-prevYaw),cos(yawNow-prevYaw))
      prevYaw=yawNow
      const angVel=clamp(dYaw/Math.max(dt,.008),-9,9)
      const springAcc=(-angVel*.085-turnLag)*64-turnVel*9.2
      turnVel+=springAcc*dt
      turnLag=clamp(turnLag+turnVel*dt,-.42,.42)
      if(wasWalking&&!walking)stopLean=.14
      wasWalking=walking
      stopLean=lerp(stopLean,0,1-Math.exp(-8*dt))
    }

    // Soft-cotton squash & stretch spring
    if(dt===0){
      squishVal=0;squishVel=0
    }else{
      const targetSq=(motion.squish??0)+pet*-.085-sit*.025-Math.abs(rubX)*.05
      const acc=(targetSq-squishVal)*120-squishVel*14
      squishVel+=acc*dt
      squishVal=clamp(squishVal+squishVel*dt,-.2,.2)
    }
    const sy=1+squishVal+breath*.012
    const sxz=1-squishVal*.55-breath*.005
    base.scale.set(sxz,sy,sxz)

    // Natural randomized blinking with occasional double-blink
    let blink=1
    if(dt>0){
      if(blinkProg>0){
        blinkProg-=dt
        const phase=1-clamp(blinkProg/.14,0,1)
        blink=1-sin(phase*PI)
        if(blinkProg<=0){
          blinkProg=0
          if(doubleBlink){doubleBlink=false;blinkClock=.16}
          else blinkClock=2.3+Math.random()*3.6
        }
      }else{
        blinkClock-=dt
        if(blinkClock<=0){
          blinkProg=.14
          doubleBlink=Math.random()<.18
        }
      }
    }

    // Smooth gaze toward attention target
    const targetGazeY=clamp((motion.gazeYaw??0)+rubX*.28,-.68,.68)
    const targetGazeX=clamp((motion.gazePitch??0)+rubY*.2,-.28,.3)
    const targetTilt=clamp((motion.tilt??0)-rubX*.34,-.32,.32)
    gazeY=lerp(gazeY,targetGazeY,gazeBlend)
    gazeX=lerp(gazeX,targetGazeX,gazeBlend)
    tiltZ=lerp(tiltZ,targetTilt,gazeBlend)

    const groove=sin(t*6.4)*dance
    const giggleWiggle=sin(t*16)*tickle
    const chew=sin(t*11)*eat
    const bedHop=bedJump*abs(sin(t*6.8))*.56
    const hop=cheer*abs(sin(t*7))*.24+tickle*abs(sin(t*11))*.09+dance*abs(sin(t*6.4))*.055+toss*abs(sin(t*8))*.11+bedHop
    const cookAct=motion.cookAct??''
    const cookPulse=motion.cookPulse??0

    pivot.position.y=height/2+bounce-sink+hop
    body.position.y=.76+breath*.014
    body.rotation.set(
      .06*walk+.1*run+.28*push+.18*stomp-.08*sit-.07*yawn+.06*pet+.05*lookOut+stopLean-.12*bump+.08*toss+.12*cook*sin(t*5)*cookPulse,
      -step*.11+groove*.12+giggleWiggle*.14+shy*.12*sin(t*4)+lounge*.16,
      -step*.06+groove*.08+giggleWiggle*.09+pet*.05*sin(t*3.6)+turnLag*.22-rubX*.1+bedJump*.14*sin(t*6.8)
    )
    const idleHeadY=(.1*sin(t*.82)*(1-walk))*(1-Math.min(1,abs(gazeY)*2))
    head.rotation.set(
      -.05+.03*breath+.1*stomp-.14*cheer-.18*yawn+.12*rub-.08*pet+.06*chat*sin(t*7)+gazeX-.08*lookOut+.12*eat+.06*chew-.14*bump+.16*read+.16*cook+.28*lounge-.12*bedJump,
      idleHeadY+gazeY+.07*chat*sin(t*3.2)+giggleWiggle*.12+.14*read*sin(t*3)+.24*lounge,
      .045*sin(t*1.55)+.08*wave*sin(t*6)+tiltZ+.11*pet*sin(t*3.2)+.1*groove+.07*rub*sin(t*8)-.1*shy+.1*bump*sin(t*14)+turnLag*.25-.12*lounge
    )
    const wagAmt=.05*step+(pet*.1+tickle*.12+cheer*.1+eat*.09+wag*.11)*sin(t*13)+turnLag*.16
    tail.position.x=wagAmt

    // Ribbon tails sway with walking, real turning velocity, giggles & sea breeze!
    ribbonTails.forEach((rt,i)=>{
      const s=i*2-1
      const energy=walk+tickle*.8+dance*.6+pet*.4+toss*.5
      rt.rotation.x=-.14*walk-.18*pose.air-wind*.35+sin(t*5.5+i)*(.07+.16*energy+wind*.18)+stopLean*.9
      rt.rotation.z=s*(.08+.07*sin(t*4+i))+wind*.12+giggleWiggle*.18+turnLag*.95
    })
    if(earTag){
      earTag.rotation.z=.22+sin(t*3.6)*(.09+.18*walk+wind*.22)+giggleWiggle*.22+groove*.16+turnLag*1.15
      earTag.rotation.x=sin(t*2.8)*(.06+wind*.14)+pet*.16+stopLean*1.1
    }

    // Expressions: happy curved eyes, rosy blush, open mouth
    const isHappy=!dizzy&&bump<.3&&mood!=='sleepy'&&(mood==='happy'||pet>.35||tickle>.35||hug>.45||cheer>.45||eat>.45||bedJump>.35||(lounge>.45&&mood!=='sleepy'))
    const isSleepy=mood==='sleepy'||yawn>.35||rub>.35
    const wantBlush=(isHappy||mood==='shy'||shy>.3||pet>.25||eat>.3)?1:0
    blushW=lerp(blushW,wantBlush,gazeBlend)
    for(const cheek of cheeks){
      const sc=1+blushW*.38
      cheek.scale.set(.072*sc,.032*(1+blushW*.45),.024)
    }
    const wantMouth=clamp(
      yawn*.95+tickle*(.55+.35*abs(sin(t*13)))+talk*(.3+.55*abs(sin(t*16)))+(mood==='surprised'||bump>.3?.68:0)+chat*(.25+.35*abs(sin(t*12)))+eat*(.25+.55*abs(sin(t*11))),
      0,1
    )
    mouthW=lerp(mouthW,wantMouth,dt===0?1:1-Math.exp(-18*dt))
    mouthOpen.visible=mouthW>.05
    if(mouthOpen.visible){
      mouthOpen.scale.set(.042+.022*mouthW,.028+.048*mouthW,.03)
    }

    const stir=sin((t+6)*6)
    for(let i=0;i<2;i++){
      const s=i*2-1
      const swing=step*s
      ears[i].rotation.z=-s*(.22+.08*walk*sin(stride*2)+.1*pet*sin(t*5)+.09*tickle*sin(t*14)+(mood==='curious'||mood==='surprised'||bump>.3?-.12:0))+turnLag*.45
      eyes[i].visible=!dizzy&&!isHappy
      happyEyes[i].visible=isHappy
      crosses[i].visible=dizzy
      const lidBase=isSleepy?.46:mood==='surprised'||bump>.3?1.15:1
      eyes[i].scale.y=Math.max(.08,blink*lidBase*(1-.9*max(hug,rub)))
      highlights[i].position.set(-.016+gazeY*.022,.024-gazeX*.018,.038)

      const leg=legs[i]
      leg.rotation.x=lerp(swing*(.7+.25*run),-.42-.3*s,pose.air)
      leg.rotation.x=lerp(leg.rotation.x,-1.48+.09*sin(t*3+i),sit)
      leg.rotation.x=lerp(leg.rotation.x,sin(t*6.4+i*PI)*.18,dance)
      leg.rotation.x=lerp(leg.rotation.x,i===0?-.32+.1*sin(t*2.4):-.62,lounge)
      leg.rotation.x=lerp(leg.rotation.x,s*sin(t*6.8)*.55-.28,bedJump)
      leg.rotation.z=s*(.08*pose.air+.18*sit+.12*stomp+.1*lounge+.24*bedJump)

      const arm=arms[i]
      const greet=i===1?wave:0
      const rubArm=i===0?rub:0
      const yawnArm=i===1?yawn:0
      const bumpArm=i===1?bump:0
      let ax=-swing*(.68+.22*run)
      ax=lerp(ax,-1.45,push)
      ax=lerp(ax,-1.35,hug)
      ax=lerp(ax,-.35,sit)
      ax=lerp(ax,-1.55+.14*sin(t*8),yawnArm)
      ax=lerp(ax,-2.0+.14*sin(t*12),rubArm)
      ax=lerp(ax,-1.05+.32*sin(t*6.4+i*PI),dance)
      ax=lerp(ax,-1.15+.28*sin(t*14+i*PI),tickle)
      ax=lerp(ax,-1.48+.08*sin(t*5),shy)
      ax=lerp(ax,-.65+.22*sin(t*7+i*2),chat)
      ax=lerp(ax,-.52,lookOut)
      ax=lerp(ax,-1.65+.18*chew,eat)
      ax=lerp(ax,-2.05+.12*sin(t*14),bumpArm)
      ax=lerp(ax,-1.35-.35*sin(t*8),toss)
      ax=lerp(ax,-1.12,read)
      ax=lerp(ax,-1.32-.22*stir,play)
      if(lounge>.001){
        ax=lerp(ax,i===1?-2.25:-.65+.06*breath,lounge)
      }
      if(bedJump>.001){
        ax=lerp(ax,-.35-.3*abs(sin(t*6.8)),bedJump)
      }
      if(cook>.001){
        if(i===1){
          const cAx=cookAct==='flip'?-1.55-cookPulse*.65:cookAct==='chop'?-1.35-abs(sin(t*14))*.42*Math.max(.35,cookPulse):cookAct==='whisk'?-1.48+.24*sin(t*16):-1.38+.14*sin(t*6)
          ax=lerp(ax,cAx,cook)
        }else{
          ax=lerp(ax,-.95+.08*breath,cook)
        }
      }
      const az=s*(
        .24+pose.air*1.15
        +greet*(2.0+.45*sin(t*11))
        +cheer*(2.2+.35*sin(t*10+i))
        +bedJump*(2.1+.4*sin(t*6.8))
        +stomp*.85
        +yawn*(i===0?.95:0)
        +dance*(.55+.25*sin(t*6.4+i*PI))
        +tickle*(.85+.35*sin(t*16))
        +pet*(.42+.14*sin(t*5))
        +bump*(i===0?.75:.1)
        +toss*.35
        +lounge*(i===1?.32:-.24)
      )
      const ayCook=i===1&&cook>.001?(-.18+sin(t*(cookAct==='whisk'?16:6))*(cookAct==='whisk'?.34:.22))*cook:0
      arm.rotation.set(ax,-s*(.25*hug+.34*shy+.3*rubArm+.22*yawnArm+.38*eat+.28*bumpArm+.25*play)+ayCook+(i===0?lounge*.36:-lounge*.25),az,'YXZ')
    }
  }

  setOutfit(readSave().story?.bubuOutfit??[])
  addEventListener('bubu-outfit-change',e=>setOutfit(e.detail))
  animate(0,0,false,false)
  return {root,pivot,rig:base,body,head,arms,legs,eyes,happyEyes,cheeks,mouthOpen,ears,height,bow,animate,poke,setOutfit,setChefGear}
}

const {min,max,abs}=Math
