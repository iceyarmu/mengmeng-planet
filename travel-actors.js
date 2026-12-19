import * as T from 'three'
import {group,box} from './art.js'
import {buildActor} from './home-actors.js'
import {buildBubu} from './bubu-actor.js'
import {buildCauliflower,buildCarrot} from './veggie-actors.js'
import {readSave} from './world-save.js'

const {clamp,lerp,smoothstep}=T.MathUtils
const {sin,cos}=Math

export function travelActor(parent,index){
  if(index===4){
    const root=group(parent)
    const bubu=buildBubu(root)
    bubu.root.scale.setScalar(.9)
    bubu.setOutfit?.(readSave().story?.bubuOutfit??[])
    root.name='布布'
    const state={air:false,action:''}
    const live={mood:'normal',talk:0,gazeYaw:0}
    function animate(t,dt,walking,air,dizzy=false,action='',motion={}){
      state.air=air;state.action=action
      const mapped=action==='hug'?'hug':action==='sit'?'sit':action==='wave'?'wave':action==='eat'?'eat':''
      bubu.animate(t,dt,walking,air,dizzy,mapped,{
        ...motion,
        mood:action==='lie'?'happy':(motion.mood??live.mood),
        talk:motion.talk??live.talk,
        gazeYaw:motion.gazeYaw??live.gazeYaw
      })
      const lean=clamp(motion.turn??0,-1,1)
      bubu.pivot.rotation.x=action==='swim'?.46:action==='lie'?-1.18:0
      bubu.pivot.rotation.y=action==='surf'?.48:0
      bubu.pivot.rotation.z=action==='surf'?-lean*.32:0
      if(action==='surf'){
        bubu.arms[0].rotation.z=-1.35+.14*sin(t*5)
        bubu.arms[1].rotation.z=1.35-.14*sin(t*5)
      }
      if(action==='lie'){
        bubu.legs[0].rotation.x=-.22
        bubu.legs[1].rotation.x=-.22
        bubu.arms[0].rotation.set(-.15,0,-.55,'YXZ')
        bubu.arms[1].rotation.set(-.15,0,.55,'YXZ')
      }
    }
    function react(kind,t){
      const act=kind==='win'?'cheer':'sit'
      bubu.animate(t,0,false,false,false,act)
    }
    animate(0,0,false,false)
    return {root,index:4,height:bubu.height*.9,pivot:bubu.pivot,body:bubu.body,head:bubu.head,animate,react,state,live,setOutfit:bubu.setOutfit}
  }
  if(index===5||index===6){
    const root=group(parent)
    const veggie=index===5?buildCauliflower(root):buildCarrot(root)
    veggie.setAccessory?.(readSave().social?.accessories?.[index]===true)
    root.name=veggie.root.name
    const state=veggie.state
    const live=veggie.live
    function animate(t,dt,walking,air,dizzy=false,action='',motion={}){
      veggie.animate(t,dt,walking,air,dizzy,action,{
        ...motion,
        mood:action==='lie'?'happy':(motion.mood??live.mood),
        talk:motion.talk??live.talk,
        gazeYaw:motion.gazeYaw??live.gazeYaw
      })
    }
    function react(kind,t){
      veggie.react(kind,t)
    }
    animate(0,0,false,false)
    return {root,index,height:veggie.height,pivot:veggie.pivot,body:veggie.body,head:veggie.head,animate,react,state,live,setAccessory:veggie.setAccessory}
  }
  // Keep character proportions below the game-controlled roll and respawn transforms.
  const root=group(parent)
  const pivot=group(root)
  const model=buildActor(pivot,index)
  const {height,body,head,arms,legs,eyes,happyEyes,highlights,cheeks,mouthOpen,ears,hood,tail}=model
  root.name=model.root.name
  model.root.position.y=-height/2
  const crosses=eyes.map(eye=>{
    const cross=group(head,eye.position.x,eye.position.y,eye.position.z+.024)
    for(const tilt of [-.78,.78]){
      box(cross,0x311c1c,0,0,0,.175,.033,.035,.015).rotation.z=tilt
    }
    return cross
  })
  const state={air:false,action:''}
  const live={mood:'normal',talk:0,gazeYaw:0}
  let stride=0
  let blinkClock=1.7+Math.random()*2.8,blinkProg=0,doubleBlink=false
  let blushW=0,mouthW=0
  const pose={walk:0,run:0,air:0,sit:0,swim:0,climb:0,wave:0,hug:0,eat:0,surf:0,lie:0}
  function animate(t,dt,walking,air,dizzy=false,action='',motion={}){
    state.air=air
    state.action=action
    const speed=motion.speed??(walking?4.4:0)
    const run=smoothstep(speed,4.4,7.6)
    const gait=Math.min(1,speed/3.3)
    const blend=dt===0?1:1-Math.exp(-17*dt)
    pose.walk=lerp(pose.walk,gait,blend)
    pose.run=lerp(pose.run,run,blend)
    pose.air=lerp(pose.air,air?1:0,blend)
    for(const id of ['sit','swim','climb','wave','hug','eat','surf','lie']){
      pose[id]=lerp(pose[id],action===id?1:0,blend)
    }
    const {walk,swim,sit,wave,hug,eat,climb,surf,lie}=pose
    const leap=pose.air*(1-climb)*(1-swim)*(1-surf)
    const lean=clamp(motion.turn??0,-1,1)*(walk+surf)
    const stop=motion.stop??0,land=motion.land??0
    const idle=(motion.idle??0)%14
    const rub=!walking&&!air&&!action?smoothstep(idle,7,7.5)*(1-smoothstep(idle,9,9.5)):0
    const chew=sin(t*13)*eat
    const mood=motion.mood??live.mood??'normal'
    const talk=motion.talk??live.talk??0
    const gazeYaw=clamp(motion.gazeYaw??live.gazeYaw??0,-.55,.55)
    stride+=dt*(6+speed*1.16)*1.9/height
    const step=sin(stride)*walk*(1-surf)*(1-lie)
    const bounce=step*step*(.052+.036*run)
    const breath=sin(t*2.65)
    const sink=land*.088+stop*.035+sit*.255+surf*.11+lie*.26
    pivot.position.y=height/2+(bounce-sink)*height/1.9+swim*(.055*sin(t*4)+.046+Math.max(0,1.9-height)*.31)
    pivot.rotation.x=.46*swim-1.18*lie
    pivot.rotation.y=.52*surf
    pivot.rotation.z=-lean*.32*surf
    body.position.y=.65+breath*.011
    body.rotation.set(.07*walk+.12*pose.run+.13*land+.08*stop-.06*sit+.16*surf,-step*.13,-step*.068-lean*.13)
    head.rotation.set(
      -.068-.054*walk+.025*breath+.147*rub+.08*chew+.15*land-.38*swim+.085*hug+.26*lie,
      .12*sin(t*.95)*(1-walk)+lean*.23+gazeYaw-.42*surf,
      .05*sin(t*1.88)-wave*.104+.067*rub*sin(t*9)+.055*step
    )
    if(hood){
      hood.rotation.x=.127*walk*cos(stride*2)+.16*land
      hood.rotation.z=-.115*step
    }
    tail.position.x=.053*step+(mood==='happy'||wave>.3?.085*sin(t*14):0)
    // Natural randomized blinking
    let blink=1
    if(dt>0){
      if(blinkProg>0){
        blinkProg-=dt
        blink=1-sin((1-clamp(blinkProg/.14,0,1))*Math.PI)
        if(blinkProg<=0){
          blinkProg=0
          if(doubleBlink){doubleBlink=false;blinkClock=.16}
          else blinkClock=2.1+Math.random()*3.4
        }
      }else{
        blinkClock-=dt
        if(blinkClock<=0){blinkProg=.14;doubleBlink=Math.random()<.18}
      }
    }
    const isHappy=!dizzy&&(mood==='happy'||hug>.45||wave>.45||eat>.45||lie>.45)
    blushW=lerp(blushW,isHappy||mood==='shy'?1:0,dt===0?1:1-Math.exp(-8*dt))
    for(const cheek of cheeks){
      const sc=1+blushW*.36
      cheek.scale.set(.064*sc,.026*(1+blushW*.42),.02)
    }
    const wantMouth=clamp(talk*(.35+.55*Math.abs(sin(t*16)))+eat*(.25+.5*Math.abs(chew)),0,1)
    mouthW=lerp(mouthW,wantMouth,dt===0?1:1-Math.exp(-16*dt))
    mouthOpen.visible=mouthW>.06
    if(mouthOpen.visible)mouthOpen.scale.set(.036+.02*mouthW,.022+.04*mouthW,.026)

    for(let i=0;i<2;i++){
      const s=i*2-1
      const swing=step*s
      const earWobble=walk*.116*sin(stride*2-.64)
      ears[i].rotation.z=s*(.068+earWobble-land*.442+.22*rub)
      eyes[i].visible=!dizzy&&!isHappy
      happyEyes[i].visible=isHappy
      crosses[i].visible=dizzy
      eyes[i].scale.y=Math.max(.077,blink*(1-.94*Math.max(rub,hug)))
      highlights[i].position.set(-.018+gazeYaw*.02,.03,.037)
      const leg=legs[i]
      const knee=swing*(.757+.294*run)
      leg.rotation.x=lerp(knee,-.366-.48*s-.012*(motion.vertical??0),leap)
      leg.rotation.x=lerp(leg.rotation.x,-1.48+.128*sin(4*t+i*1.1),sit)
      leg.rotation.x=lerp(leg.rotation.x,-.47-swing*.56,climb)
      leg.rotation.x=lerp(leg.rotation.x,-.24+s*.24,surf)
      leg.rotation.x=lerp(leg.rotation.x,-.18,lie)
      leg.rotation.z=s*(.096*leap+.159*sit+.24*surf+.08*lie)
      const arm=arms[i]
      const greet=i===1?wave:0
      const rubEye=i===0?rub:0
      arm.position.set(s*.364,.255,.22*rubEye+.18*eat+.107*hug)
      const reach=hug+eat+rubEye
      let raise=-swing*(.73+.258*run)
      raise=lerp(raise,-2.4+swing*.6,climb)
      raise=lerp(raise,-.77+.55*cos(5*t),swim)
      raise=lerp(raise,-.46,sit)
      raise=lerp(raise,-.14,surf)
      raise=lerp(raise,-.18,lie)
      raise=lerp(raise,-1.47,hug)
      raise=lerp(raise,-1.958+.13*chew,eat)
      raise=lerp(raise,-2.39+.131*sin(t*13),rubEye)
      const spread=.19+leap*1.25+greet*(2.05+.45*sin(t*12))+swim*(1.41+.52*sin(5*t))+surf*(1.28+.18*sin(t*5+i))+lie*.45
      arm.rotation.set(raise,-s*(.32*hug+.39*eat+.3*rubEye),s*spread*(1-reach),'YXZ')
    }
  }
  function react(kind,t){
    animate(t,0,false,false)
    const wave=Math.sin(Math.PI*t)
    const beat=Math.abs(Math.sin(Math.PI*3*t))
    if(kind==='win'){
      pivot.position.y+=.52*beat
      head.rotation.z=.14*Math.sin(t*12)
      for(const [i,arm] of arms.entries()){
        arm.rotation.z=(i*2-1)*(1.8+.85*beat)
        legs[i].rotation.x=(i*2-1)*beat*.6
      }
      return
    }
    const sit=Math.min(1,wave*3)
    const rub=kind==='rub'
    pivot.position.y-=.22*sit
    head.rotation.x+=sit*(rub ? .14 : .28*beat)
    head.rotation.z=.13*Math.sin(t*16)
    for(const [i,arm] of arms.entries()){
      const side=i*2-1
      eyes[i].scale.y=1-.9*sit
      legs[i].rotation.x=-1.47*sit
      legs[i].rotation.z=side*.22*sit
      arm.rotation.order='YXZ'
      arm.position.z=(rub ? .19 : .24)*sit
      arm.position.x=side*(.364+(rub ? .04 : .16)*sit)
      arm.rotation.y=-side*(rub ? .32 : .08)*sit
      arm.rotation.z=side*.17*(1-sit)
      arm.rotation.x=-sit*(rub ? 1.98+.33*beat : .06+beat*1.37)
    }
  }
  animate(0,0,false,false)
  return {root,index,height,pivot,body,head,animate,react,state,live}
}

export function travelParty(scene,leader,guests,floor){
  const members=guests.map(index=>travelActor(scene,index))
  return travelFormation(leader,members,floor)
}

// Also used when the same actors continue into another scene.
export function travelFormation(leader,members,floor,{gap=.25,slots:preferred}={}){
  const pos=leader.root.position
  const trail=[]
  const target=new T.Vector3()
  const ahead=new T.Vector3()
  const slots=members.map(()=>new T.Vector3())
  // V-shaped / flanking idle slots around the leader (avoiding dead-center camera ray behind leader)
  const offsets=preferred??[
    [-1.45,-.35],[1.42,-.45],[-1.25,.85],[1.25,.85],[-1.95,.25],[1.95,.25],
    [-.95,-1.15],[.95,-1.15],[0,-1.45],[-1.18,1.55],[1.18,1.55],[0,1.65]
  ]
  // Staggered flanking offsets while walking so 3+ plushies trot in a neat V-formation
  // instead of a single-file column straight into the camera lens!
  const walkFlanks=preferred??[
    [-1.18,0],[1.18,0],[-1.72,.2],[1.72,.2],[-2.15,.5],[2.15,.5]
  ]
  const heading=new T.Vector2(0,-1)

  function validGround(x,z,refY,tol=.75){
    if(!floor)return refY
    const y=floor(x,z)
    return Math.abs(y-refY)<=tol?y:null
  }

  // Spread out on a shared landing without pushing the player or stacking on top of each other.
  function formation(){
    const available=[]
    const fwdX=heading.x,fwdZ=heading.y
    const rightX=-fwdZ,rightZ=fwdX
    for(const scale of [1,.72,.52]){
      for(const [side,front] of offsets){
        const x=pos.x+(rightX*side+fwdX*front)*scale
        const z=pos.z+(rightZ*side+fwdZ*front)*scale
        const y=validGround(x,z,pos.y,.75)
        if(y===null)continue
        if(Math.hypot(x-pos.x,z-pos.z)<.92*scale)continue
        if(available.some(p=>Math.hypot(x-p.x,z-p.z)<.98*scale))continue
        const slot=slots[available.length]
        slot.set(x,y,z)
        available.push(slot)
        if(available.length===members.length)return
      }
    }
    // Fallback on narrow bridges/docks: stagger gently behind along heading rather than inside leader!
    for(let i=available.length;i<members.length;i++){
      const back=1.15+i*.85
      const side=(i%2===0?-1:1)*.45
      const x=pos.x-fwdX*back+rightX*side
      const z=pos.z-fwdZ*back+rightZ*side
      const y=validGround(x,z,pos.y,1.1)
      if(y!==null)slots[i].set(x,y,z)
      else slots[i].set(pos.x+(i%2===0?-.55:.55),pos.y,pos.z+.7+.4*i)
    }
  }
  function reset(){
    trail.length=0
    heading.set(sin(leader.root.rotation.y),cos(leader.root.rotation.y))
    if(heading.lengthSq()<.01)heading.set(0,-1)
    else heading.normalize()
    if(!members.length)return
    formation()
    members.forEach((member,i)=>{
      member.root.position.copy(slots[i])
      member.root.rotation.y=leader.root.rotation.y
      member.animate(0,0,false,false)
    })
  }
  // A footprint on a cloud or a vacuum cleaner moves with its platform.
  function footprint(frame,out){
    out.copy(frame.pos)
    if(frame.ride){
      out.x+=frame.ride.x-frame.x
      out.z+=frame.ride.z-frame.z
    }
    return out
  }
  function update(time,dt,ride){
    if(!members.length||dt<=0)return
    const previous=trail.at(-1)
    if(previous&&(time<previous.time||previous.pos.distanceTo(pos)>3.2))reset()
    if(previous){
      const mdx=pos.x-previous.pos.x,mdz=pos.z-previous.pos.z
      const mlen=Math.hypot(mdx,mdz)
      if(mlen>.015){
        const k=1-Math.exp(-7*dt)
        heading.x=lerp(heading.x,mdx/mlen,k)
        heading.y=lerp(heading.y,mdz/mlen,k)
        if(heading.lengthSq()>.001)heading.normalize()
      }
    }
    if(!trail.length||trail.at(-1).time!==time){
      trail.push({time,pos:pos.clone(),...leader.state,ride,x:ride?.x,z:ride?.z})
    }
    while(trail.length>1&&trail[1].time<time-gap*(members.length+1))trail.shift()
    if(!leader.state.air&&leader.state.action!=='climb')formation()

    const rightX=-heading.y,rightZ=heading.x
    // Replay each jump and swimming stroke a fraction of a second later, with flanking separation.
    let cursor=trail.length-1
    const leaderSpeed=previous?Math.hypot(pos.x-previous.pos.x,pos.z-previous.pos.z)/Math.max(dt,.001):0
    members.forEach((member,i)=>{
      const when=time-gap*(i+1)
      while(cursor>0&&trail[cursor].time>when)cursor--
      const frame=trail[cursor],next=trail[cursor+1]
      footprint(frame,target)
      if(next&&next.time>frame.time){
        target.lerp(footprint(next,ahead),clamp((when-frame.time)/(next.time-frame.time),0,1))
      }
      // Always apply lateral flanking offset along the trail (even during jumps!)
      // so 3+ plushies keep a clean V-formation and never jump into the center camera ray!
      const [flankSide]=walkFlanks[i%walkFlanks.length]
      let flanked=false
      for(const s of [1,.7,.4]){
        const fx=target.x+rightX*flankSide*s
        const fz=target.z+rightZ*flankSide*s
        const fy=validGround(fx,fz,target.y,frame.air?2.6:.85)
        if(fy!==null){
          target.x=fx
          target.z=fz
          if(!frame.air&&frame.action!=='climb')target.y=fy
          flanked=true
          break
        }
      }
      if(!flanked&&frame.air){
        target.x+=rightX*flankSide*.55
        target.z+=rightZ*flankSide*.55
      }
      const {root}=member
      const p=root.position
      const separation=Math.hypot(target.x-pos.x,target.z-pos.z)
      const spread=leaderSpeed<.45?1:1-smoothstep(separation,.35,1.45)
      target.x=lerp(target.x,slots[i].x,spread)
      target.z=lerp(target.z,slots[i].z,spread)
      // An interpolated turn can cut through an obstacle between two valid
      // footprints. Use the assigned slot instead of dropping below the floor.
      let groundAtTarget=floor?floor(target.x,target.z):target.y
      if(groundAtTarget==null){
        target.copy(slots[i])
        groundAtTarget=target.y
      }
      const climbingLedge=frame.action==='climb'||leader.state.action==='climb'||(pos.y-groundAtTarget>.9)
      const replayAir=frame.air&&(climbingLedge||(leaderSpeed>1.25&&separation>.95))
      if(!replayAir){
        target.y=lerp(groundAtTarget,slots[i].y,spread)
      }else{
        target.y=Math.max(groundAtTarget,Math.min(target.y,groundAtTarget+1.65))
      }
      const distance=p.distanceTo(target)
      const speed=Math.min(8.5,distance/dt)
      const moving=speed>.12
      const facing=moving ? Math.atan2(target.x-p.x,target.z-p.z) : leader.root.rotation.y
      const turn=facing-root.rotation.y
      root.rotation.y+=Math.atan2(sin(turn),cos(turn))*(1-Math.exp(-10*dt))
      p.lerp(target,Math.min(1,11*dt/Math.max(.001,distance)))
      const action=frame.action==='eat'?'wave':(replayAir||frame.action==='swim'||frame.action==='climb'?frame.action:(leaderSpeed<.35&&leader.state.action==='sit'?'sit':''))
      member.animate(time+i*.53,dt,moving,replayAir,false,action,{speed})
    })

    // Pairwise horizontal separation so plushies NEVER clip inside each other or stack on each other's heads!
    for(let pass=0;pass<2;pass++){
      for(let i=0;i<members.length;i++){
        const a=members[i].root.position
        // Keep a comfortable personal bubble from the leader
        let dx=a.x-pos.x,dz=a.z-pos.z
        let d=Math.hypot(dx,dz)
        if(d<.96){
          if(d<.001){dx=(i%2===0?-1:1)*rightX;dz=(i%2===0?-1:1)*rightZ;d=Math.hypot(dx,dz)||1}
          const push=(.96-d)*.55
          const nx=a.x+dx/d*push,nz=a.z+dz/d*push
          const ny=validGround(nx,nz,a.y,.9)
          if(ny!==null){a.x=nx;a.z=nz;if(!members[i].state.air&&members[i].state.action!=='climb')a.y=ny}
        }
        // Keep plushie companions cleanly separated from each other
        for(let j=i+1;j<members.length;j++){
          const b=members[j].root.position
          dx=b.x-a.x;dz=b.z-a.z
          d=Math.hypot(dx,dz)
          if(d<1.02){
            if(d<.001){dx=rightX;dz=rightZ;d=Math.hypot(dx,dz)||1}
            const push=(1.02-d)*.5
            const ax=a.x-dx/d*push,az=a.z-dz/d*push
            const bx=b.x+dx/d*push,bz=b.z+dz/d*push
            const ay=validGround(ax,az,a.y,.9)
            const by=validGround(bx,bz,b.y,.9)
            if(ay!==null){a.x=ax;a.z=az;if(!members[i].state.air&&members[i].state.action!=='climb')a.y=ay}
            if(by!==null){b.x=bx;b.z=bz;if(!members[j].state.air&&members[j].state.action!=='climb')b.y=by}
          }
        }
      }
    }
  }
  return {members,update,reset}
}
