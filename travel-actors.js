import * as T from 'three'
import {group,box} from './art.js'
import {buildActor} from './home-actors.js'

const {clamp,lerp,smoothstep}=T.MathUtils
const {sin,cos}=Math

export function travelActor(parent,index){
  // Keep character proportions below the game-controlled roll and respawn transforms.
  const root=group(parent)
  const pivot=group(root)
  const model=buildActor(pivot,index)
  const {height,body,head,arms,legs,eyes,ears,hood,tail}=model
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
  let stride=0
  const pose={walk:0,run:0,air:0,sit:0,swim:0,climb:0,wave:0,hug:0,eat:0}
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
    for(const id of ['sit','swim','climb','wave','hug','eat']){
      pose[id]=lerp(pose[id],action===id?1:0,blend)
    }
    const {walk,swim,sit,wave,hug,eat,climb}=pose
    const leap=pose.air*(1-climb)*(1-swim)
    const lean=clamp(motion.turn??0,-1,1)*walk
    const stop=motion.stop??0,land=motion.land??0
    const idle=(motion.idle??0)%14
    const rub=!walking&&!air&&!action?smoothstep(idle,7,7.5)*(1-smoothstep(idle,9,9.5)):0
    const chew=sin(t*13)*eat
    stride+=dt*(6+speed*1.16)*1.9/height
    const step=sin(stride)*walk
    const bounce=step*step*(.052+.036*run)
    const breath=sin(t*2.65)
    const sink=land*.088+stop*.035+sit*.255
    pivot.position.y=height/2+(bounce-sink)*height/1.9+swim*(.055*sin(t*4)+.046+Math.max(0,1.9-height)*.31)
    pivot.rotation.x=.46*swim
    body.position.y=.65+breath*.011
    body.rotation.set(.07*walk+.12*pose.run+.13*land+.08*stop-.06*sit,-step*.13,-step*.068-lean*.13)
    head.rotation.set(
      -.068-.054*walk+.025*breath+.147*rub+.08*chew+.15*land-.38*swim+.085*hug,
      .12*sin(t*.95)*(1-walk)+lean*.23,
      .05*sin(t*1.88)-wave*.104+.067*rub*sin(t*9)+.055*step
    )
    if(hood){
      hood.rotation.x=.127*walk*cos(stride*2)+.16*land
      hood.rotation.z=-.115*step
    }
    tail.position.x=.053*step
    const blink=smoothstep(Math.abs(t%3.62-2.75),.021,.104)
    for(let i=0;i<2;i++){
      const s=i*2-1
      const swing=step*s
      const earWobble=walk*.116*sin(stride*2-.64)
      ears[i].rotation.z=s*(.068+earWobble-land*.442+.22*rub)
      eyes[i].visible=!dizzy
      crosses[i].visible=dizzy
      eyes[i].scale.y=Math.max(.077,blink*(1-.94*Math.max(rub,hug)))
      const leg=legs[i]
      const knee=swing*(.757+.294*run)
      leg.rotation.x=lerp(knee,-.366-.48*s-.012*(motion.vertical??0),leap)
      leg.rotation.x=lerp(leg.rotation.x,-1.48+.128*sin(4*t+i*1.1),sit)
      leg.rotation.x=lerp(leg.rotation.x,-.47-swing*.56,climb)
      leg.rotation.z=s*(.096*leap+.159*sit)
      const arm=arms[i]
      const greet=i===1?wave:0
      const rubEye=i===0?rub:0
      arm.position.set(s*.364,.255,.22*rubEye+.18*eat+.107*hug)
      const reach=hug+eat+rubEye
      let raise=-swing*(.73+.258*run)
      raise=lerp(raise,-2.4+swing*.6,climb)
      raise=lerp(raise,-.77+.55*cos(5*t),swim)
      raise=lerp(raise,-.46,sit)
      raise=lerp(raise,-1.47,hug)
      raise=lerp(raise,-1.958+.13*chew,eat)
      raise=lerp(raise,-2.39+.131*sin(t*13),rubEye)
      const spread=.19+leap*1.25+greet*(2.05+.45*sin(t*12))+swim*(1.41+.52*sin(5*t))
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
  return {root,index,height,pivot,body,animate,react,state}
}

export function travelParty(scene,leader,guests,floor){
  const members=guests.map(index=>travelActor(scene,index))
  const pos=leader.root.position
  const trail=[]
  const gap=.27
  const target=new T.Vector3()
  const ahead=new T.Vector3()
  const slots=members.map(()=>new T.Vector3())
  const offsets=[
    [-1.41,-.4],[1.34,-.56],[-.94,.7],[.88,.8],[0,-1.4],[-.83,-.8],[.83,-.8],
    [0,1.36],[-1.14,0],[1.14,0],[1.18,1.53],[-1.18,1.53],[1.18,-1.53],[-1.18,-1.53]
  ]

  // Spread out on a shared landing without pushing the player or each other.
  function formation(){
    const available=[]
    for(const scale of [1,.68,.48]){
      for(const [dx,dz] of offsets){
        const x=pos.x+dx*scale,z=pos.z+dz*scale
        const y=floor ? floor(x,z) : pos.y
        if(Math.abs(y-pos.y)>.2)continue
        if(available.some(p=>Math.hypot(x-p.x,z-p.z)<.93*scale))continue
        const slot=slots[available.length]
        slot.set(x,y,z)
        available.push(slot)
        if(available.length===members.length)return
      }
    }
    for(let i=available.length;i<members.length;i++)slots[i].copy(pos)
  }
  function reset(){
    trail.length=0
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
    if(previous&&(time<previous.time||previous.pos.distanceTo(pos)>2.5))reset()
    if(!trail.length||trail.at(-1).time!==time){
      trail.push({time,pos:pos.clone(),...leader.state,ride,x:ride?.x,z:ride?.z})
    }
    while(trail.length>1&&trail[1].time<time-gap*members.length)trail.shift()
    if(!leader.state.air&&leader.state.action!=='climb')formation()

    // Replay each jump and swimming stroke a fraction of a second later.
    let cursor=trail.length-1
    members.forEach((member,i)=>{
      const when=time-gap*(i+1)
      while(cursor>0&&trail[cursor].time>when)cursor--
      const frame=trail[cursor],next=trail[cursor+1]
      footprint(frame,target)
      if(next)target.lerp(footprint(next,ahead),clamp((when-frame.time)/(next.time-frame.time),0,1))
      const {root}=member
      const p=root.position
      const separation=Math.hypot(target.x-pos.x,target.z-pos.z)
      const spread=1-smoothstep(separation,.22,1.18)
      target.x=lerp(target.x,slots[i].x,spread)
      target.z=lerp(target.z,slots[i].z,spread)
      if(!frame.air&&!leader.state.air&&frame.action!=='climb'&&leader.state.action!=='climb'){
        target.y=lerp(target.y,slots[i].y,spread)
      }
      const distance=p.distanceTo(target)
      const speed=Math.min(8,distance/dt)
      const moving=speed>.1
      const facing=moving ? Math.atan2(target.x-p.x,target.z-p.z) : .34*(pos.x-p.x)
      const turn=facing-root.rotation.y
      root.rotation.y+=Math.atan2(sin(turn),cos(turn))*(1-Math.exp(-10*dt))
      p.lerp(target,Math.min(1,10*dt/Math.max(.001,distance)))
      const action=frame.action==='eat'?'wave':frame.action
      member.animate(time+i*.53,dt,moving,frame.air,false,action,{speed})
    })
  }
  return {members,update,reset}
}
