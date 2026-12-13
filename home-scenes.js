import {box,group} from './art.js'

// Play short scenes with the existing cast, then resume their exact activity in the house.
export function createScenes(world,actors){
  const blanket=group(world.interiors[1],-2.48,1.22,-2.7)
  box(blanket,0x779de9,0,0,0,1.65,.33,1.05,.16)
  box(blanket,0xa8dbff,0,.12,-.41,1.64,.17,.25,.075)
  for(const side of [-1,0,1])box(blanket,0xfff3dd,side*.42,.168,.03,.09,.012,.09).rotation.y=.78
  blanket.visible=false
  const shots={
    bedside:{at:[11.21,1.57,-2.48],yaw:.17,pitch:.27,w:6.85,h:5.1},
    hug:{at:[12.2,1.05,-.9],yaw:.08,pitch:.16,w:3.55,h:4.25},
    window:{at:[-.28,1.46,-1.58],yaw:-.08,pitch:.1,w:4.5,h:5.1},
    desk:{at:[15.36,1.54,6.9],yaw:-.21,pitch:.24,w:4.45,h:4.9},
    door:{at:[3.45,1.39,-2.53],yaw:-.09,pitch:.15,w:4.9,h:5.4},
    ...world.keepsakes.shots
  }
  let original,scene,elapsed=0
  function restore(){
    if(!original)return
    actors.forEach(({root},i)=>{
      const {position,yaw}=original[i]
      root.visible=true
      root.position.copy(position)
      root.rotation.y=yaw
    })
    blanket.visible=false
    original=scene=null
  }
  function stage(place,friend,player,action='talk'){
    original??=actors.map(({root})=>({position:root.position.clone(),yaw:root.rotation.y}))
    for(const a of actors)a.root.visible=false
    const helper=actors[player===friend?0:player]
    const guest=actors[friend]
    blanket.visible=action==='sleep'
    const shot={...shots[place]}
    scene={place,helper,guest,action,shot}
    elapsed=0
  }
  function placeActor(actor,x,y,z,yaw,pose){
    actor.root.visible=true
    actor.root.position.set(x,y,z)
    actor.root.rotation.y=yaw
    actor.animate(elapsed,1/60,pose)
  }
  const landscape=matchMedia('(max-height:500px) and (orientation:landscape)')
  function tick(dt,panelHeight){
    if(!scene)return
    elapsed+=dt
    const {place,helper,guest,action,shot}=scene
    const greet=elapsed<1.4?'wave':'idle'
    if(place==='bedside'){
      if(action==='sleep')placeActor(guest,9.52,1,-3.18,0,'sleep')
      else placeActor(guest,10.74,1,-1.81,.91,'sit')
      placeActor(helper,11.94,0,-1.73,-1.03,action==='sleep'?'idle':greet)
    }else if(place==='hug'){
      const run=action==='morning'?Math.min(1,elapsed/1.14):1
      const gap=.245*(guest.height+helper.height)
      placeActor(helper,12.2+gap/2,0,-.92,-1.55,run<1?'wave':'hug')
      placeActor(guest,12.2-gap/2-1.9*(1-run),0,-.92+.95*(1-run),1.64,run<1?'walk':'hug')
    }else if(place==='door'||place==='window'||place==='desk'){
      const [cx,,cz]=shot.at
      placeActor(guest,cx-.72,0,cz+.52,.7,greet)
      placeActor(helper,cx+.65,0,cz+.66,-.86,place==='desk'?'read':'idle')
    }
    shot.lift=landscape.matches?0:Math.min(innerHeight*.28,panelHeight*.5)
    shot.shift=landscape.matches?innerWidth*.24:0
    shot.w=shots[place].w*(landscape.matches?2:1)
    const night=place==='bedside'||(place==='hug'&&action!=='morning')
    const dawn=action==='morning'?Math.max(0,1-elapsed*1.35):0
    let memory
    if(!scene.saved&&elapsed>.24){
      if(action==='sleep')memory=['wish-lamp','星星亮起来了']
      if(place==='chime')memory=['wish-chime','把海浪带回家']
      scene.saved=true
    }
    return {shot,light:night?1:dawn,memory}
  }
  return {stage,tick,restore}
}
