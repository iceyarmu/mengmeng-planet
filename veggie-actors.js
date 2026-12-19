import * as T from 'three'
import {ball,box,disc,group,paint,addFleece} from './art.js'
import plushUrl from './plush.jpg'

const {sin,cos,abs,PI}=Math
const {clamp,lerp,smoothstep}=T.MathUtils

let sharedPlush=null
function plushMap(){
  if(sharedPlush)return sharedPlush
  sharedPlush=new T.TextureLoader().load(plushUrl)
  sharedPlush.colorSpace=T.SRGBColorSpace
  sharedPlush.wrapS=sharedPlush.wrapT=T.RepeatWrapping
  sharedPlush.repeat.set(5,3)
  return sharedPlush
}

function mesh(parent,geometry,material,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,material)
  m.position.set(x,y,z)
  m.castShadow=m.receiveShadow=true
  parent.add(m)
  return m
}

let cachedGingham=null
function ginghamMaterial(){
  if(cachedGingham)return cachedGingham
  const tex=paint(c=>{
    // Crisp IKEA-style blue-and-white woven gingham plaid matching reference photo
    c.fillStyle='#f3f6fb'
    c.fillRect(0,0,512,512)
    const step=64
    // Horizontal translucent royal-blue bands
    c.fillStyle='rgba(46,79,168,0.48)'
    for(let y=0;y<512;y+=step*2)c.fillRect(0,y,512,step)
    // Vertical translucent royal-blue bands (overlapping squares turn deep navy-blue!)
    c.fillStyle='rgba(36,63,148,0.56)'
    for(let x=0;x<512;x+=step*2)c.fillRect(x,0,step,512)
    // Deepen intersections cleanly for vivid blue-white gingham contrast
    c.fillStyle='#20398c'
    for(let y=0;y<512;y+=step*2){
      for(let x=0;x<512;x+=step*2){
        c.fillRect(x,y,step,step)
      }
    }
    // Subtle cotton twill weave micro-lines
    c.strokeStyle='rgba(255,255,255,0.12)'
    c.lineWidth=2
    for(let i=0;i<512;i+=8){
      c.beginPath();c.moveTo(i,0);c.lineTo(i,512);c.stroke()
      c.beginPath();c.moveTo(0,i);c.lineTo(512,i);c.stroke()
    }
  })
  tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.repeat.set(3,1.2)
  cachedGingham=new T.MeshStandardMaterial({
    map:tex,
    bumpMap:plushMap(),
    bumpScale:.012,
    roughness:.85,
    metalness:.02
  })
  return cachedGingham
}

let cachedCarrotSkin=null
function carrotSkinMaterial(){
  if(cachedCarrotSkin)return cachedCarrotSkin
  const tex=paint(c=>{
    // Bright vibrant tangerine-orange plush base
    const grad=c.createLinearGradient(0,0,0,512)
    grad.addColorStop(0,'#f25d1d')
    grad.addColorStop(.5,'#f46a22')
    grad.addColorStop(1,'#ec5f1c')
    c.fillStyle=grad
    c.fillRect(0,0,512,512)

    // Subtle organic plush mottling
    let seed=42
    const rand=()=>((seed=(seed*16807)%2147483647)/2147483647)
    for(let i=0;i<160;i++){
      c.fillStyle=rand()>.5?'rgba(255,152,72,0.14)':'rgba(196,68,18,0.11)'
      c.beginPath()
      c.ellipse(rand()*512,rand()*512,18+rand()*34,7+rand()*12,0,0,PI*2)
      c.fill()
    }

    // Iconic short horizontal dark orange-red carrot flecks/stripes matching Photos 2 & 3
    // Keep a small cleaner zone around the front lower-middle face (u≈0.25 or 0.75, v≈0.58..0.82)
    for(let row=0;row<16;row++){
      const y=22+row*30.5
      const count=row<3?4:row<7?6:8
      for(let k=0;k<count;k++){
        const x=((k+.5)/count)*512+(rand()-.5)*46
        const w=15+rand()*20
        const h=3.6+rand()*3.6
        const tilt=(rand()-.5)*.14
        const shade=rand()>.45?'#bd3913':'#cf481a'
        c.save()
        c.translate((x+512)%512,y+(rand()-.5)*10)
        c.rotate(tilt)
        c.fillStyle=shade
        c.beginPath()
        c.moveTo(-w*.5,0)
        c.quadraticCurveTo(0,h*1.15,w*.5,0)
        c.quadraticCurveTo(0,-h*.45,-w*.5,0)
        c.fill()
        c.restore()
      }
    }
  })
  tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=T.RepeatWrapping
  tex.wrapT=T.ClampToEdgeWrapping
  cachedCarrotSkin=new T.MeshStandardMaterial({
    map:tex,
    bumpMap:plushMap(),
    bumpScale:.028,
    roughness:.86,
    metalness:.02
  })
  return cachedCarrotSkin
}

let cachedGreenShorts=null
function greenShortsMaterial(){
  if(cachedGreenShorts)return cachedGreenShorts
  const tex=paint(c=>{
    // Olive/leaf green vertical-striped cotton shorts matching Photos 2 & 3
    c.fillStyle='#78a647'
    c.fillRect(0,0,512,512)
    // Subtle lighter warm green broad panels
    c.fillStyle='rgba(148,192,94,0.32)'
    for(let x=0;x<512;x+=64)c.fillRect(x+8,0,26,512)
    // Crisp dark forest-green vertical stripes
    c.fillStyle='#3d6d26'
    for(let x=0;x<512;x+=36){
      c.fillRect(x,0,6,512)
    }
    // Subtle lighter stitch detail along top & bottom hem
    c.strokeStyle='rgba(50,92,28,0.55)'
    c.lineWidth=4
    c.setLineDash([12,8])
    c.beginPath();c.moveTo(0,486);c.lineTo(512,486);c.stroke()
    c.setLineDash([])
    // Soft woven texture
    c.strokeStyle='rgba(255,255,255,0.08)'
    c.lineWidth=2
    for(let y=0;y<512;y+=10){
      c.beginPath();c.moveTo(0,y);c.lineTo(512,y);c.stroke()
    }
  })
  tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.repeat.set(2.4,1)
  cachedGreenShorts=new T.MeshStandardMaterial({
    map:tex,
    bumpMap:plushMap(),
    bumpScale:.014,
    roughness:.84,
    metalness:.02
  })
  return cachedGreenShorts
}

let cachedBlackCord=null
function blackCordMaterial(){
  if(cachedBlackCord)return cachedBlackCord
  cachedBlackCord=new T.MeshStandardMaterial({
    color:0x1b181d,
    bumpMap:plushMap(),
    bumpScale:.016,
    roughness:.9,
    metalness:.02
  })
  return cachedBlackCord
}

function buildSlenderArm(parent,side,x,y,z,curveOut=.07,len=.44,upTurn=0){
  const arm=group(parent,x,y,z)
  const mat=blackCordMaterial()
  const pts=[
    new T.Vector3(0,0,0),
    new T.Vector3(side*(.055+curveOut*.5),-len*.36,.01),
    new T.Vector3(side*(.07+curveOut),-len*.72+upTurn*.06,.025),
    new T.Vector3(side*(.045+curveOut*.8),-len+upTurn*.16,.035)
  ]
  const tube=new T.TubeGeometry(new T.CatmullRomCurve3(pts),14,.041,10,false)
  mesh(arm,tube,mat)
  const tip=pts[pts.length-1]
  // Soft rounded plush mitten hand
  ball(arm,mat,tip.x,tip.y,tip.z,.062,.068,.056)
  ball(arm,mat,tip.x-side*.035,tip.y+.025,tip.z+.02,.034,.038,.032)
  return arm
}

function buildSlenderLeg(parent,side,x,y,len=.38){
  const leg=group(parent,x,y,0)
  const mat=blackCordMaterial()
  const pts=[
    new T.Vector3(0,0,0),
    new T.Vector3(side*.012,-len*.5,.006),
    new T.Vector3(side*.018,-len,.014)
  ]
  const tube=new T.TubeGeometry(new T.CatmullRomCurve3(pts),10,.043,10,false)
  mesh(leg,tube,mat)
  // Soft rounded black plush boot/foot resting at y ≈ -len - 0.04
  ball(leg,mat,side*.018,-len-.01,.052,.066,.052,.112)
  return leg
}

function buildMiniChefGear(head,body,{hatPos=[0,.55,0],hatScale=.86,apronPos=[0,.12,.27],apronScale=.85}){
  const hat=group(head,...hatPos)
  hat.scale.setScalar(hatScale)
  const white=new T.MeshStandardMaterial({color:0xfffaf0,roughness:.78})
  disc(hat,white,0,.07,0,.23,.14)
  disc(hat,0xd9444a,0,.01,0,.238,.04)
  for(let i=0;i<6;i++){
    const a=i*PI*2/6
    ball(hat,white,cos(a)*.125,.195,sin(a)*.125,.135,.115,.135)
  }
  ball(hat,white,0,.24,0,.155,.125,.155)
  hat.visible=false

  const apron=group(body,...apronPos)
  apron.scale.setScalar(apronScale)
  const tex=paint(c=>{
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
  const mat=new T.MeshStandardMaterial({map:tex,roughness:.8})
  box(apron,mat,0,0,0,.44,.46,.065,.028)
  box(apron,0xfff6e0,0,.27,-.02,.26,.12,.045,.02)
  apron.visible=false
  return {hat,apron}
}

/**
 * Shared rich animation driver for Cauliflower (菜花) and Carrot (胡萝卜).
 * Supports ALL home poses + ALL travel/park/bay/aquarium/challenge poses!
 */
function createVeggieController({
  root,pivot,base,body,head,arms,legs,eyes,happyEyes,highlights,crosses,cheeks,mouthOpen,
  height,armBaseX,armBaseY,armBaseZ,armRestSpread,bodyBaseY,headBaseY,
  extraSway=null,strideTempo=10.6,breathTempo=2.7,waddleMul=1.08,
  setAccessory,setChefGear
}){
  const state={air:false,action:''}
  const live={mood:'normal',talk:0,gazeYaw:0}
  let stride=0,prevStrideSin=0
  let blinkClock=1.6+Math.random()*2.8,blinkProg=0,doubleBlink=false
  let gazeY=0,gazeX=0,tiltZ=0,mouthW=0,blushW=0,squishVal=0,squishVel=0
  let prevYaw=null,turnLag=0,turnVel=0,stopLean=0,wasWalking=false
  let prevAct=''

  const w={
    walk:0,run:0,air:0,sit:0,sleep:0,lounge:0,bedJump:0,hug:0,carry:0,held:0,
    read:0,cook:0,play:0,wave:0,yawn:0,rub:0,dance:0,tickle:0,pet:0,shy:0,
    chat:0,lookOut:0,cheer:0,eat:0,bump:0,toss:0,spin:0,swim:0,climb:0,surf:0,lie:0
  }

  function poke(strength=.16){
    squishVel-=strength*14
  }

  function animate(t,dt,walking=false,air=false,dizzy=false,action='',motion={}){
    state.air=air
    state.action=action
    if(action!==prevAct&&dt>0){
      if(action==='sit'||action==='sleep'||action==='lounge')squishVel-=1.35
      else if(action==='cheer'||action==='tickle'||action==='toss'||action==='spin'||action==='bedJump')squishVel+=1.65
      else if(action==='bump')squishVel-=2.0
      prevAct=action
    }
    const speed=motion.speed??(walking?4.4:0)
    const run=smoothstep(speed,4.4,7.6)
    const gait=walking?Math.min(1,Math.max(.55,speed/3.4)):0
    const blend=dt===0?1:1-Math.exp(-12*dt)
    const gazeBlend=dt===0?1:1-Math.exp(-7*dt)

    w.walk=lerp(w.walk,gait,blend)
    w.run=lerp(w.run,run,blend)
    w.air=lerp(w.air,air?1:0,blend)
    for(const k of [
      'sit','sleep','lounge','bedJump','hug','carry','held','read','cook','play',
      'wave','yawn','rub','dance','tickle','pet','shy','chat','lookOut','cheer',
      'eat','bump','toss','spin','swim','climb','surf','lie'
    ]){
      w[k]=lerp(w[k],action===k?1:0,blend)
    }

    const prevS=prevStrideSin
    if(walking)stride+=dt*(strideTempo+speed*.65)
    const curS=sin(stride)
    if(walking&&dt>0&&((prevS<=0&&curS>0)||(prevS>=0&&curS<0))){
      motion.onStep?.()
    }
    prevStrideSin=curS

    const leap=w.air*(1-w.climb)*(1-w.swim)*(1-w.surf)
    const lean=clamp(motion.turn??0,-1,1)*(w.walk+w.surf)
    const stop=motion.stop??0,land=motion.land??0
    const step=curS*w.walk*(1-w.surf)*(1-w.lie)
    const bounce=step*step*(.052+.032*w.run)
    const breath=sin(t*breathTempo)
    const mood=motion.mood??live.mood??'normal'
    const talk=motion.talk??live.talk??0
    const wag=motion.wag??0
    const rubX=motion.rubX??0
    const rubY=motion.rubY??0
    const cookAct=motion.cookAct??''
    const cookPulse=motion.cookPulse??0

    // Turning spring lag for soft plush follow-through
    if(dt===0){
      prevYaw=root.rotation.y
      turnLag=0;turnVel=0;stopLean=0;wasWalking=walking
    }else{
      const yawNow=root.rotation.y
      if(prevYaw===null)prevYaw=yawNow
      const dYaw=Math.atan2(sin(yawNow-prevYaw),cos(yawNow-prevYaw))
      prevYaw=yawNow
      const angVel=clamp(dYaw/Math.max(dt,.008),-9,9)
      const springAcc=(-angVel*.085-turnLag)*60-turnVel*8.8
      turnVel+=springAcc*dt
      turnLag=clamp(turnLag+turnVel*dt,-.42,.42)
      if(wasWalking&&!walking)stopLean=.14
      wasWalking=walking
      stopLean=lerp(stopLean,0,1-Math.exp(-8*dt))
    }

    // Soft-plush squash & stretch spring
    if(dt===0){
      squishVal=0;squishVel=0
    }else{
      const targetSq=(motion.squish??0)+w.pet*-.085-w.sit*.025-abs(rubX)*.05
      const acc=(targetSq-squishVal)*120-squishVel*14
      squishVel+=acc*dt
      squishVal=clamp(squishVal+squishVel*dt,-.2,.2)
    }
    const sy=1+squishVal+breath*.014
    const sxz=1-squishVal*.52-breath*.006
    base.scale.set(sxz,sy,sxz)

    // Natural randomized blinking
    let blink=1
    if(dt>0){
      if(blinkProg>0){
        blinkProg-=dt
        const phase=1-clamp(blinkProg/.14,0,1)
        blink=1-sin(phase*PI)
        if(blinkProg<=0){
          blinkProg=0
          if(doubleBlink){doubleBlink=false;blinkClock=.16}
          else blinkClock=2.1+Math.random()*3.4
        }
      }else{
        blinkClock-=dt
        if(blinkClock<=0){
          blinkProg=.14
          doubleBlink=Math.random()<.18
        }
      }
    }

    // Attention gaze
    gazeY=lerp(gazeY,clamp((motion.gazeYaw??live.gazeYaw??0)+rubX*.28,-.62,.62),gazeBlend)
    gazeX=lerp(gazeX,clamp((motion.gazePitch??0)+rubY*.2,-.24,.26),gazeBlend)
    tiltZ=lerp(tiltZ,clamp((motion.tilt??0)-rubX*.32,-.3,.3),gazeBlend)

    const groove=sin(t*6.4)*w.dance
    const giggle=sin(t*16)*w.tickle
    const chew=sin(t*11)*w.eat
    const bedHop=w.bedJump*abs(sin(t*6.8))*.56
    const hop=w.cheer*abs(sin(t*7.4))*.25+w.tickle*abs(sin(t*11))*.09+w.dance*abs(sin(t*6.4))*.055+w.toss*abs(sin(t*8))*.11+w.spin*abs(sin(t*9))*.09+bedHop
    const sink=land*.085+stop*.03+w.sit*.24+w.surf*.1+w.lie*.24

    // Pivot transforms (sleep, lounge, swim, surf, lie, spin, bounce)
    const loungeTilt=mood==='sleepy'?-1.46:-1.24
    pivot.position.y=height/2+bounce-sink+hop+w.swim*(.055*sin(t*4)+.06)
    pivot.rotation.x=-PI/2*w.sleep+loungeTilt*w.lounge+.46*w.swim-1.18*w.lie
    pivot.rotation.y=.48*w.surf+(w.spin>.01?(t*6.2)%(PI*2)*w.spin:0)
    pivot.rotation.z=-lean*.3*w.surf

    // Body sway & bounce
    body.position.y=bodyBaseY+breath*.012+abs(step)*.048
    body.rotation.set(
      .055*w.walk+.09*w.run+.1*land+.06*stop-.05*w.sit-.06*w.yawn+.05*w.pet+.05*w.lookOut+stopLean-.11*w.bump+.07*w.toss+.1*w.cook*sin(t*5)*cookPulse+.14*w.surf,
      -step*.09*waddleMul+groove*.12+giggle*.14+w.shy*.11*sin(t*4)+w.lounge*.16,
      step*.075*waddleMul+breath*.016+groove*.085+giggle*.09+w.pet*.05*sin(t*3.6)+turnLag*.2-rubX*.1+w.bedJump*.14*sin(t*6.8)-lean*.12
    )

    // Head / upper veggie plush expressive nod, tilt & gaze
    const idleYaw=.08*sin(t*1.05)*(1-w.walk)*(1-Math.min(1,abs(gazeY)*2))
    let hx=breath*.026-.04+gazeX*.75-.14*w.yawn+.1*w.rub-.06*w.pet-.12*w.cheer-.06*w.lookOut+.05*w.chat*sin(t*7)+.09*w.eat+.045*chew-.11*w.bump+.12*w.read+.12*w.cook-.24*w.swim+.22*w.lie
    let hy=idleYaw+gazeY*.72+lean*.18+.06*w.chat*sin(t*3.1)+giggle*.11+.12*w.read*sin(t*3)-.32*w.surf
    let hz=sin(t*1.65)*.042+tiltZ*.85+.095*w.pet*sin(t*3.4)+.1*groove+.06*w.rub*sin(t*8)-.09*w.shy+.07*w.wave*sin(t*6)+.09*w.bump*sin(t*14)+turnLag*.24
    hx=lerp(hx,.02,w.sleep)
    hy=lerp(hy,.2,w.sleep)
    hz=lerp(hz,.024*breath,w.sleep)
    hy=lerp(hy,.34,w.hug)
    hz=lerp(hz,.1*breath,w.held)
    if(w.lounge>.01){
      hx=lerp(hx,.26,w.lounge)
      hy=lerp(hy,.22+gazeY*.5,w.lounge)
      hz=lerp(hz,-.1+.03*breath,w.lounge)
    }
    if(w.bedJump>.01)hx=lerp(hx,-.11,w.bedJump)
    head.position.set(w.hug*.06,headBaseY,0)
    head.rotation.set(hx,hy,hz)

    // Extra bouncy secondary motion (broccoli floret crown wobble / carrot sprout)
    extraSway?.({t,step,walk:w.walk,breath,turnLag,stopLean,giggle,groove,pet:w.pet,hop,wag})

    // Facial expressions
    const isSleepy=mood==='sleepy'||w.yawn>.35||w.rub>.35
    const isHappy=!dizzy&&w.sleep<.3&&w.bump<.3&&!isSleepy&&(mood==='happy'||w.pet>.35||w.tickle>.35||w.hug>.45||w.cheer>.45||w.eat>.45||w.bedJump>.35||w.wave>.45||(w.lounge>.45&&mood!=='sleepy'))
    const wantBlush=(isHappy||mood==='shy'||w.shy>.3||w.pet>.25||w.eat>.3)?1:0
    blushW=lerp(blushW,wantBlush,gazeBlend)
    for(const cheek of cheeks){
      const [bx,by,bz]=cheek.userData.baseScale
      const sc=1+blushW*.38
      cheek.scale.set(bx*sc,by*(1+blushW*.42),bz)
      cheek.visible=blushW>.08
    }
    const wantMouth=clamp(
      w.yawn*.92+w.tickle*(.5+.35*abs(sin(t*13)))+talk*(.3+.55*abs(sin(t*16)))+(mood==='surprised'||w.bump>.3?.65:0)+w.chat*(.25+.35*abs(sin(t*12)))+w.eat*(.25+.55*abs(sin(t*11))),
      0,1
    )
    mouthW=lerp(mouthW,wantMouth,dt===0?1:1-Math.exp(-18*dt))
    mouthOpen.visible=mouthW>.06
    if(mouthOpen.visible){
      mouthOpen.scale.set(.026+.018*mouthW,.018+.036*mouthW,.018)
    }

    const reach=clamp(w.hug+w.carry,0,1)
    const stir=sin(t*6)
    for(let i=0;i<2;i++){
      const side=i*2-1
      eyes[i].visible=!dizzy&&!isHappy
      happyEyes[i].visible=!dizzy&&isHappy
      crosses[i].visible=dizzy
      const lidBase=isSleepy?(w.lounge>.4?.16:.48):mood==='surprised'||w.bump>.3?1.15:1
      const sleepShut=1-w.sleep*.9
      const rubShut=1-w.rub*.9
      eyes[i].scale.y=Math.max(.09,blink*lidBase*sleepShut*rubShut)
      if(highlights[i]){
        highlights[i].position.set(-.007+gazeY*.008,.011-gazeX*.007,.017)
      }

      // Legs
      const leg=legs[i]
      let lx=side*step*(.72+.25*w.run)
      lx=lerp(lx,-.34-.42*side-.01*(motion.vertical??0),leap)
      lx=lerp(lx,-1.44+.09*sin(t*3.2+i*1.2),w.sit)
      lx=lerp(lx,-.52+side*.22*breath,w.held)
      lx=lerp(lx,-.44-side*step*.52,w.climb)
      lx=lerp(lx,-.22+side*.22,w.surf)
      lx=lerp(lx,-.2,w.lie)
      lx=lerp(lx,sin(t*6.4+i*PI)*.2,w.dance)
      lx=lerp(lx,side*abs(sin(t*7.4))*.45,w.cheer)
      lx=lerp(lx,i===0?-.26+.1*sin(t*2.4):-.58,w.lounge)
      lx=lerp(lx,side*sin(t*6.8)*.55-.26,w.bedJump)
      const ly=side*(.22*w.sit+.12*w.lounge+.16*w.bedJump)
      const lz=side*(.09*leap+.12*w.sit+.22*w.surf+.08*w.lie)
      leg.rotation.set(lx,ly,lz,'YXZ')

      // Arms
      const arm=arms[i]
      const axPos=side*(armBaseX+w.hug*.06)
      const azPos=armBaseZ+.12*reach+.14*(i===0?w.rub:0)+.1*w.shy+.11*w.eat
      arm.position.set(axPos,armBaseY,azPos)

      let ax=-side*step*(.68+.24*w.run)
      let ay=0
      let az=side*(armRestSpread+.045*breath)
      // Air / jump
      if(leap>.001){
        ax=lerp(ax,-.25,leap)
        az=lerp(az,side*1.28,leap)
      }
      // Climb / swim / surf / lie / sit
      if(w.climb>.001)ax=lerp(ax,-2.3+side*step*.55,w.climb)
      if(w.swim>.001){
        ax=lerp(ax,-.75+.52*cos(5*t),w.swim)
        az=lerp(az,side*(1.35+.45*sin(5*t)),w.swim)
      }
      if(w.surf>.001){
        ax=lerp(ax,-.14,w.surf)
        az=lerp(az,side*(1.3+.18*sin(t*5+i)),w.surf)
      }
      if(w.lie>.001){
        ax=lerp(ax,-.16,w.lie)
        az=lerp(az,side*.55,w.lie)
      }
      if(w.sit>.001){
        ax=lerp(ax,-.42,w.sit)
      }
      // Sleep / held
      const rest=clamp(w.sleep+w.held,0,1)
      if(rest>.001){
        ax=lerp(ax,-.25,rest)
        az=lerp(az,side*lerp(.48,.78,w.held),rest)
      }
      // Hug / carry
      if(reach>.001){
        ax=lerp(ax,lerp(-1.28,-1.52,w.hug),reach)
        ay=lerp(ay,-side*.14,reach)
        az=lerp(az,0,reach)
      }
      // Read / play
      const holdProp=clamp(w.read+w.play,0,1)
      if(holdProp>.001){
        ax=lerp(ax,lerp(-1.08,-1.35-.2*stir,w.play),holdProp)
        ay=lerp(ay,-.3*side*w.play,holdProp)
        az=lerp(az,0,holdProp)
      }
      // Cook
      if(w.cook>.001){
        if(i===1){
          const cAx=cookAct==='flip'?-1.55-cookPulse*.6:cookAct==='chop'?-1.35-abs(sin(t*14))*.38*Math.max(.35,cookPulse):cookAct==='whisk'?-1.42+.22*sin(t*16):-1.38+breath*.1
          const cAy=cookAct==='whisk'?-.16+.32*sin(t*16):-.14+stir*.2
          ax=lerp(ax,cAx,w.cook);ay=lerp(ay,cAy,w.cook);az=lerp(az,0,w.cook)
        }else{
          ax=lerp(ax,-.92+breath*.08,w.cook);ay=lerp(ay,.2,w.cook);az=lerp(az,-.16,w.cook)
        }
      }
      // Lounge
      if(w.lounge>.001){
        if(i===1){ax=lerp(ax,-1.72+.05*breath,w.lounge);ay=lerp(ay,-.1,w.lounge);az=lerp(az,.58,w.lounge)}
        else{ax=lerp(ax,-.58+.06*breath,w.lounge);ay=lerp(ay,.28,w.lounge);az=lerp(az,-.22,w.lounge)}
      }
      // BedJump
      if(w.bedJump>.001){
        ax=lerp(ax,-.32-.3*abs(sin(t*6.8)),w.bedJump)
        az=lerp(az,side*(2.05+.38*sin(t*6.8)),w.bedJump)
      }
      // Wave (right arm)
      if(i===1&&w.wave>.001){
        ax=lerp(ax,-.24,w.wave)
        az=lerp(az,2.1+.4*sin(t*11),w.wave)
      }
      // Yawn
      if(w.yawn>.001){
        if(i===1){ax=lerp(ax,-1.55+.1*sin(t*7),w.yawn);ay=lerp(ay,-.26,w.yawn);az=lerp(az,.14,w.yawn)}
        else{ax=lerp(ax,-.42,w.yawn);az=lerp(az,-1.05,w.yawn)}
      }
      // Rub eye
      if(i===0&&w.rub>.001){
        ax=lerp(ax,-2.05+.12*sin(t*12),w.rub);ay=lerp(ay,.28,w.rub);az=lerp(az,-.16,w.rub)
      }
      // Dance
      if(w.dance>.001){
        ax=lerp(ax,-.95+.3*sin(t*6.4+i*PI),w.dance)
        az=lerp(az,side*(.72+.3*sin(t*6.4+i*PI)),w.dance)
      }
      // Tickle
      if(w.tickle>.001){
        ax=lerp(ax,-1.05+.26*sin(t*14+i*PI),w.tickle)
        az=lerp(az,side*(1.02+.35*sin(t*16)),w.tickle)
      }
      // Petted bliss
      if(w.pet>.001){
        ax=lerp(ax,-.38,w.pet)
        az=lerp(az,side*(.58+.18*sin(t*5)),w.pet)
      }
      // Shy
      if(w.shy>.001){
        ax=lerp(ax,-1.42+.08*sin(t*5),w.shy);ay=lerp(ay,-side*.32,w.shy);az=lerp(az,side*.18,w.shy)
      }
      // Chat
      if(w.chat>.001){
        ax=lerp(ax,-.58+.22*sin(t*7+i*2),w.chat);az=lerp(az,side*.44,w.chat)
      }
      // LookOut
      if(w.lookOut>.001){
        ax=lerp(ax,-.42,w.lookOut);az=lerp(az,side*.28,w.lookOut)
      }
      // Cheer
      if(w.cheer>.001){
        ax=lerp(ax,-.24,w.cheer);az=lerp(az,side*(2.1+.38*sin(t*10+i)),w.cheer)
      }
      // Eat
      if(w.eat>.001){
        ax=lerp(ax,-1.6+.16*chew,w.eat);ay=lerp(ay,-side*.34,w.eat);az=lerp(az,side*.08,w.eat)
      }
      // Bump
      if(w.bump>.001){
        if(i===1){ax=lerp(ax,-1.95+.12*sin(t*14),w.bump);ay=lerp(ay,-.24,w.bump);az=lerp(az,.12,w.bump)}
        else{ax=lerp(ax,-.32,w.bump);az=lerp(az,-.75,w.bump)}
      }
      // Toss
      if(w.toss>.001){
        ax=lerp(ax,-1.28-.32*sin(t*8),w.toss);ay=lerp(ay,-side*.2,w.toss);az=lerp(az,side*.36,w.toss)
      }
      arm.rotation.set(ax,ay,az,'YXZ')
    }
  }

  function react(kind,t){
    animate(t,0,false,false)
    const wave=sin(PI*t)
    const beat=abs(sin(PI*3*t))
    if(kind==='win'){
      pivot.position.y+=.48*beat
      head.rotation.z=.13*sin(t*12)
      for(let i=0;i<2;i++){
        arms[i].rotation.z=(i*2-1)*(1.85+.7*beat)
        legs[i].rotation.x=(i*2-1)*beat*.55
      }
      return
    }
    const sit=Math.min(1,wave*3)
    const rub=kind==='rub'
    pivot.position.y-=.2*sit
    head.rotation.x+=sit*(rub?.12:.22*beat)
    head.rotation.z=.11*sin(t*16)
    for(let i=0;i<2;i++){
      const side=i*2-1
      eyes[i].scale.y=1-.88*sit
      legs[i].rotation.x=-1.42*sit
      legs[i].rotation.z=side*.2*sit
      arms[i].rotation.set(-sit*(rub?1.85+.3*beat:.08+beat*1.25),-side*(rub?.28:.08)*sit,side*.2*(1-sit),'YXZ')
    }
  }

  animate(0,0,false,false)
  return {
    root,height,pivot,body,head,arms,legs,eyes,
    animate,react,poke,state,live,setAccessory,setChefGear
  }
}

/**
 * Builds 菜花 (Broccoli Plush, index 5) based on reference photos 1 & 3:
 * - Lush, voluminous multi-lobed deep sage-green broccoli floret crown
 * - Pale yellow-green tapered plush stalk with gentle face: curved thin eyebrows,
 *   black dot eyes, tiny J-hook nose, sweet small smile
 * - Classic blue-and-white gingham pleated mini skirt/shorts
 * - Slender black arms and legs with soft rounded plush hands/feet
 */
export function buildCauliflower(parent){
  const height=1.82
  const root=group(parent)
  root.name='菜花'
  const pivot=group(root,0,height/2,0)
  const base=group(pivot,0,-height/2,0)

  const pMap=plushMap()
  const stemMat=new T.MeshStandardMaterial({
    color:0xb1da78,
    map:pMap,
    bumpMap:pMap,
    bumpScale:.028,
    roughness:.9,
    metalness:.01
  })
  const crownMid=new T.MeshStandardMaterial({
    color:0x557b3e,
    map:pMap,
    bumpMap:pMap,
    bumpScale:.042,
    roughness:.92,
    metalness:.01
  })
  const crownLight=new T.MeshStandardMaterial({
    color:0x668d4b,
    map:pMap,
    bumpMap:pMap,
    bumpScale:.04,
    roughness:.91,
    metalness:.01
  })
  const crownDeep=new T.MeshStandardMaterial({
    color:0x3e5e2d,
    map:pMap,
    bumpMap:pMap,
    bumpScale:.044,
    roughness:.94,
    metalness:.01
  })
  const inkMat=new T.MeshStandardMaterial({color:0x1b171c,roughness:.35})
  const gingham=ginghamMaterial()

  // Slender black legs extending from below gingham skirt
  const legs=[
    buildSlenderLeg(base,-1,-.135,.41,.36),
    buildSlenderLeg(base,1,.135,.41,.36)
  ]

  // Lower body: gingham mini skirt + lower stem seat
  const body=group(base,0,.43,0)

  // Pleated flared blue-and-white gingham skirt (LatheGeometry with gentle vertical folds)
  const skirtProfile=[
    [.295,0],[.302,.04],[.285,.12],[.265,.20],[.248,.255],[.01,.26]
  ]
  const skirtGeo=new T.LatheGeometry(skirtProfile.map(p=>new T.Vector2(...p)),40)
  const sPos=skirtGeo.attributes.position
  for(let i=0;i<sPos.count;i++){
    const x=sPos.getX(i),y=sPos.getY(i),z=sPos.getZ(i)
    const r=Math.hypot(x,z)
    if(r>.05){
      const a=Math.atan2(z,x)
      const pleat=1+(.052*(1-y/.27))*sin(a*10)
      sPos.setX(i,x*pleat)
      sPos.setZ(i,z*pleat*.88)
    }
  }
  skirtGeo.computeVertexNormals()
  mesh(body,skirtGeo,gingham,0,-.01,0)
  // Underside inner cap so skirt never appears hollow from low camera angles
  disc(body,0x1d3373,0,.01,0,.265,.025)
  // Soft seamless lower stem core overlapping into head stem
  disc(body,stemMat,0,.28,0,.238,.2)

  // Slender black arms attached right at the waist/top edge of the gingham skirt
  const arms=[
    buildSlenderArm(body,-1,-.245,.25,.01,.065,.43,0),
    buildSlenderArm(body,1,.245,.25,.01,.065,.43,0)
  ]

  // Upper stem + face + fluffy broccoli crown inside head group
  const head=group(body,0,.26,0)

  // Tapered plush yellow-green stalk (slightly wider toward the crown, matching Photo 1 & 3)
  const stemProfile=[
    [.01,-.03],[.232,-.02],[.242,.08],[.254,.21],[.272,.35],[.292,.48],[.302,.57],[.26,.63],[.01,.64]
  ]
  const stemGeo=new T.LatheGeometry(stemProfile.map(p=>new T.Vector2(...p)),36)
  const stPos=stemGeo.attributes.position
  for(let i=0;i<stPos.count;i++){
    const x=stPos.getX(i),y=stPos.getY(i),z=stPos.getZ(i)
    const gentleCrease=1+.016*sin(y*22)
    stPos.setX(i,x*gentleCrease)
    stPos.setZ(i,z*gentleCrease*.9)
  }
  stemGeo.computeVertexNormals()
  mesh(head,stemGeo,stemMat,0,0,0)

  // Soft facial features embroidered on the pale green stem (matching Photo 1 & 3!)
  const eyes=[],happyEyes=[],highlights=[],crosses=[],cheeks=[]
  const browGeo=new T.TorusGeometry(.028,.0065,6,12,PI*.82)
  const happyGeo=new T.TorusGeometry(.036,.0085,6,14,PI)
  const cheekMat=new T.MeshStandardMaterial({color:0xf3927e,roughness:.85})

  for(const side of [-1,1]){
    // High thin curved eyebrows (flush on tapered stem surface)
    const brow=new T.Mesh(browGeo,inkMat)
    brow.position.set(side*.118,.405,.235)
    brow.rotation.z=side*-.12+.22
    brow.rotation.y=side*.34
    head.add(brow)

    // Wide-set small black oval dot eyes
    const eye=group(head,side*.122,.265,.214)
    eye.rotation.y=side*.42
    ball(eye,inkMat,0,0,0,.022,.031,.017)
    const hl=ball(eye,0xffffff,-.007,.011,.017,.0065)
    hl.castShadow=false
    eyes.push(eye)
    highlights.push(hl)

    // Curved happy ^ ^ eyes
    const happy=new T.Mesh(happyGeo,inkMat)
    happy.position.set(side*.122,.256,.219)
    happy.rotation.y=side*.42
    happy.visible=false
    head.add(happy)
    happyEyes.push(happy)

    // Dizzy X X crosses (for challenge mode tumbles)
    const cross=group(head,side*.122,.265,.224)
    cross.rotation.y=side*.42
    for(const tilt of [-.78,.78]){
      box(cross,inkMat,0,0,0,.07,.016,.016,.006).rotation.z=tilt
    }
    cross.visible=false
    crosses.push(cross)

    // Soft blushing cheeks
    const cheek=ball(head,cheekMat,side*.162,.185,.180,.042,.022,.015)
    cheek.userData.baseScale=[.042,.022,.015]
    cheek.rotation.y=side*.56
    cheek.castShadow=false
    cheek.visible=false
    cheeks.push(cheek)
  }

  // Cute tiny hook/J-shaped embroidered nose right below eye level (Photo 1 & 3!)
  const nose=new T.Mesh(new T.TorusGeometry(.021,.0068,6,12,PI*1.12),inkMat)
  nose.position.set(.004,.155,.230)
  nose.rotation.set(0,0,PI*.92)
  head.add(nose)

  // Gentle small smiling curve below the nose
  const smile=new T.Mesh(new T.TorusGeometry(.038,.0075,6,14,PI*.92),inkMat)
  smile.position.set(0,.085,.224)
  smile.rotation.z=PI*1.04
  head.add(smile)

  // Open mouth for talking/eating/yawning
  const mouthOpen=ball(head,0x7c2d3a,0,.068,.220,.028,.026,.018)
  mouthOpen.castShadow=false
  mouthOpen.visible=false

  // Lush, puffy, multi-lobed deep-green broccoli floret crown!
  const crown=group(head,0,.58,-.02)
  // Core plush dome with subtle fuzzy velvet fleece
  const core=ball(crown,crownDeep,0,.24,0,.43,.34,.36)
  addFleece(core,0x587e42,2600)

  // Pinched deep-green collar where crown gathers onto the stem
  disc(crown,crownDeep,0,.03,0,.31,.07)

  // Bottom gathered ring: 8 chunky slightly vertical puffy lobes hugging the top of the stalk
  for(let i=0;i<8;i++){
    const a=(i/8)*PI*2+.18
    const r=.325+(i%2)*.03
    const mat=i%3===0?crownDeep:crownMid
    const lobe=ball(crown,mat,cos(a)*r,.12+(i%2)*.025,sin(a)*r*.86,.185,.21,.175)
    lobe.rotation.z=-cos(a)*.22
    lobe.rotation.x=sin(a)*.18
  }

  // Middle voluminous cloud ring: 8 big rounded puffy florets giving wide iconic broccoli silhouette
  for(let i=0;i<8;i++){
    const a=(i/8)*PI*2+.55
    const r=.355+(i%2)*.035
    const mat=i%2===0?crownLight:crownMid
    ball(crown,mat,cos(a)*r,.30+(i%2)*.03,sin(a)*r*.84,.21,.20,.19)
  }

  // Front face-framing lush puffs (like the signature gathered cushion puffs in Photos 1 & 3)
  ball(crown,crownMid,-.15,.19,.28,.195,.21,.175)
  ball(crown,crownLight,.14,.18,.29,.20,.215,.18)
  ball(crown,crownLight,-.17,.36,.24,.20,.195,.185)
  ball(crown,crownMid,.16,.35,.25,.205,.20,.185)

  // Top twin iconic big puffy broccoli domes + back fullness
  ball(crown,crownLight,-.18,.49,.05,.23,.21,.21)
  ball(crown,crownLight,.18,.48,.04,.235,.215,.21)
  ball(crown,crownMid,0,.47,-.15,.24,.21,.20)
  ball(crown,crownMid,0,.39,.14,.19,.18,.18)

  // Exclusive 3D Accessory (Bond >= 20): Cute white-petal & golden daisy flower hairclip!
  const accessory=group(crown,-.36,.44,.22)
  accessory.rotation.set(.18,-.32,.35)
  const petalMat=new T.MeshStandardMaterial({color:0xfffcf2,roughness:.6})
  for(let i=0;i<7;i++){
    const a=(i/7)*PI*2
    ball(accessory,petalMat,cos(a)*.075,sin(a)*.075,0,.042,.042,.024)
  }
  ball(accessory,0xffc936,0,0,.018,.045,.045,.03)
  accessory.visible=false

  // Chef gear for interactive kitchen cooking
  const chefGear=buildMiniChefGear(crown,head,{
    hatPos:[0,.61,.02],
    hatScale:.92,
    apronPos:[0,.2,.27],
    apronScale:.72
  })

  function setAccessory(on){accessory.visible=!!on}
  function setChefGear(on){
    chefGear.hat.visible=!!on
    chefGear.apron.visible=!!on
  }

  // Tag raycast parts: broccoli crown + face stem -> 'head'; skirt + limbs -> 'body'
  root.traverse(o=>{o.userData.actorPart='body'})
  head.traverse(o=>{o.userData.actorPart='head'})

  return createVeggieController({
    root,pivot,base,body,head,arms,legs,eyes,happyEyes,highlights,crosses,cheeks,mouthOpen,
    height,
    armBaseX:.245,armBaseY:.25,armBaseZ:.01,armRestSpread:.34,
    bodyBaseY:.43,headBaseY:.26,
    strideTempo:10.8,breathTempo:2.75,waddleMul:1.05,
    extraSway:({t,step,walk,breath,turnLag,stopLean,giggle,groove,pet,hop,wag})=>{
      crown.rotation.z=turnLag*.45-step*.06+groove*.08+giggle*.1+pet*.08*sin(t*6)+wag*.06*sin(t*12)
      crown.rotation.x=-.04*walk+stopLean*.45+.025*breath-hop*.18
      const puff=1+.018*breath+hop*.05
      crown.scale.set(puff,1/Math.sqrt(puff),puff)
    },
    setAccessory,setChefGear
  })
}

/**
 * Builds 胡萝卜 (Carrot Plush, index 6) based on reference photos 2 & 3:
 * - Tall plump rounded orange carrot cone with authentic short horizontal dark-orange flecks
 * - Friendly wide-set black oval dot eyes and cute curved smile on lower-middle cone
 * - Olive/leaf green vertical-striped shorts with two distinct short pant legs
 * - Slender black arms curving cheerfully outward/upward and slender black legs with rounded feet
 */
export function buildCarrot(parent){
  const height=1.98
  const root=group(parent)
  root.name='胡萝卜'
  const pivot=group(root,0,height/2,0)
  const base=group(pivot,0,-height/2,0)

  const carrotMat=carrotSkinMaterial()
  const shortsMat=greenShortsMaterial()
  const inkMat=new T.MeshStandardMaterial({color:0x1b171c,roughness:.35})

  // Slender black legs extending from inside the green striped shorts
  const legs=[
    buildSlenderLeg(base,-1,-.195,.41,.36),
    buildSlenderLeg(base,1,.195,.41,.36)
  ]

  // Lower body: olive/leaf-green vertical-striped shorts (waistband + two distinct short pant legs!)
  const body=group(base,0,.43,0)

  // Gathered waistband skirt core
  const waistProfile=[
    [.01,.05],[.445,.06],[.458,.14],[.448,.24],[.428,.31],[.01,.32]
  ]
  const waistGeo=new T.LatheGeometry(waistProfile.map(p=>new T.Vector2(...p)),40)
  const wPos=waistGeo.attributes.position
  for(let i=0;i<wPos.count;i++){
    const x=wPos.getX(i),y=wPos.getY(i),z=wPos.getZ(i)
    const r=Math.hypot(x,z)
    if(r>.05){
      const a=Math.atan2(z,x)
      const gather=1+.028*sin(a*12)
      wPos.setX(i,x*gather)
      wPos.setZ(i,z*gather*.84)
    }
  }
  waistGeo.computeVertexNormals()
  mesh(body,waistGeo,shortsMat,0,-.01,0)

  // Two distinct plump short pant legs so the shorts silhouette matches Photos 2 & 3!
  const legCuffGeo=new T.CylinderGeometry(.215,.252,.26,24,1,false)
  const hemMat=new T.MeshStandardMaterial({color:0x3f6e28,roughness:.88})
  for(const side of [-1,1]){
    const cuff=mesh(body,legCuffGeo,shortsMat,side*.225,.075,0)
    cuff.scale.set(1.06,1,.86)
    cuff.rotation.z=side*.12
    // Subtle dark-green pocket seam accent on outer hip
    const pocket=box(body,hemMat,side*.42,.22,.11,.02,.09,.085,.006)
    pocket.rotation.z=side*.25
  }
  // Underside inner dark green cap
  disc(body,0x355c22,0,.04,0,.35,.025)

  // Tall plump orange carrot cone + face + arms inside head group (pivoted at shorts waist)
  const head=group(body,0,.25,0)

  // Tall plump rounded carrot cone (broad plump base tapering smoothly to rounded gently-curved tip!)
  const coneProfile=[
    [.01,-.02],[.405,-.01],[.442,.06],[.452,.16],[.436,.29],[.402,.44],
    [.356,.60],[.304,.76],[.246,.92],[.184,1.06],[.124,1.17],[.072,1.24],[.032,1.28],[.001,1.30]
  ]
  const coneGeo=new T.LatheGeometry(coneProfile.map(p=>new T.Vector2(...p)),44)
  const cPos=coneGeo.attributes.position
  for(let i=0;i<cPos.count;i++){
    const x=cPos.getX(i),y=cPos.getY(i),z=cPos.getZ(i)
    // Gentle organic tip bend (just like the charming slight top tilt in Photos 2 & 3!)
    const tipBend=.038*smoothstep(y,.72,1.30)*smoothstep(y,.72,1.30)
    // Soft plush cushion flattening front-to-back (keep X wide & Z flattened, no 90deg Y rotation!)
    cPos.setX(i,x+tipBend)
    cPos.setZ(i,z*.83)
  }
  coneGeo.computeVertexNormals()
  mesh(head,coneGeo,carrotMat,0,0,0)

  // Cute embroidered face on the lower-middle front of the carrot cone (faithful to Photos 2 & 3!)
  const eyes=[],happyEyes=[],highlights=[],crosses=[],cheeks=[]
  const happyGeo=new T.TorusGeometry(.044,.0105,6,14,PI)
  const cheekMat=new T.MeshStandardMaterial({color:0xff9b7d,roughness:.85})

  for(const side of [-1,1]){
    // Wide-set cute black oval dot eyes (placed flush proud of front cone surface at y = 0.415)
    const eye=group(head,side*.175,.415,.318)
    eye.rotation.set(-.18,side*.4,0)
    ball(eye,inkMat,0,0,0,.032,.041,.022)
    const hl=ball(eye,0xffffff,-.009,.013,.020,.008)
    hl.castShadow=false
    eyes.push(eye)
    highlights.push(hl)

    // Happy curved ^ ^ eyes
    const happy=new T.Mesh(happyGeo,inkMat)
    happy.position.set(side*.175,.405,.324)
    happy.rotation.set(-.18,side*.4,0)
    happy.visible=false
    head.add(happy)
    happyEyes.push(happy)

    // Dizzy X X crosses
    const cross=group(head,side*.175,.415,.332)
    cross.rotation.set(-.18,side*.4,0)
    for(const tilt of [-.78,.78]){
      box(cross,inkMat,0,0,0,.084,.019,.019,.006).rotation.z=tilt
    }
    cross.visible=false
    crosses.push(cross)

    // Soft blushing cheeks
    const cheek=ball(head,cheekMat,side*.24,.325,.298,.048,.024,.016)
    cheek.userData.baseScale=[.048,.024,.016]
    cheek.rotation.set(-.16,side*.5,0)
    cheek.castShadow=false
    cheek.visible=false
    cheeks.push(cheek)
  }

  // Cute curved black smile centered below the eyes (no eyebrows, no nose, faithful to Photos 2 & 3!)
  const smile=new T.Mesh(new T.TorusGeometry(.054,.0105,6,14,PI*.92),inkMat)
  smile.position.set(0,.215,.379)
  smile.rotation.set(-.14,0,PI*1.04)
  head.add(smile)

  // Animated open mouth for talking/eating/yawning
  const mouthOpen=ball(head,0x7c2d3a,0,.192,.376,.034,.032,.022)
  mouthOpen.castShadow=false
  mouthOpen.visible=false

  // Slender black arms mounted on lower sides of the carrot cone just above the green shorts
  const arms=[
    buildSlenderArm(head,-1,-.415,.22,.02,.09,.43,.18),
    buildSlenderArm(head,1,.415,.22,.02,.09,.43,.18)
  ]

  // Exclusive 3D Accessory (Bond >= 20): Cute twin-leaf green sprout perched right on the carrot tip!
  const accessory=group(head,.036,1.29,0)
  const sproutMat=new T.MeshStandardMaterial({color:0x4da83b,roughness:.72})
  const stemSprout=new T.Mesh(new T.CylinderGeometry(.016,.022,.13,8),sproutMat)
  stemSprout.position.y=.06
  accessory.add(stemSprout)
  for(const side of [-1,1]){
    const leaf=ball(accessory,sproutMat,side*.095,.145,.01,.11,.048,.058)
    leaf.rotation.z=side*.45
    leaf.rotation.y=side*-.22
  }
  accessory.visible=false

  // Chef gear for interactive kitchen cooking
  const chefGear=buildMiniChefGear(head,head,{
    hatPos:[.03,1.22,0],
    hatScale:.76,
    apronPos:[0,.26,.38],
    apronScale:.84
  })

  function setAccessory(on){accessory.visible=!!on}
  function setChefGear(on){
    chefGear.hat.visible=!!on
    chefGear.apron.visible=!!on
  }

  // Tag raycast parts: green shorts + legs -> 'body'; orange carrot cone + face -> 'head'
  root.traverse(o=>{o.userData.actorPart='body'})
  head.traverse(o=>{o.userData.actorPart='head'})
  // Keep arms as 'body' so tapping near the sides/belly can also tickle!
  for(const a of arms)a.traverse(o=>{o.userData.actorPart='body'})

  return createVeggieController({
    root,pivot,base,body,head,arms,legs,eyes,happyEyes,highlights,crosses,cheeks,mouthOpen,
    height,
    armBaseX:.415,armBaseY:.22,armBaseZ:.02,armRestSpread:.52,
    bodyBaseY:.43,headBaseY:.25,
    strideTempo:11.4,breathTempo:2.9,waddleMul:1.15,
    extraSway:({t,turnLag,groove,giggle,pet,wag})=>{
      if(accessory.visible){
        accessory.rotation.z=turnLag*.75+sin(t*4.5)*.08+groove*.15+giggle*.2+pet*.12*sin(t*7)+wag*.12*sin(t*13)
      }
    },
    setAccessory,setChefGear
  })
}
